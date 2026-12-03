'use client';

import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Drawer } from './drawer';
import { ConfirmDialog } from './confirm-dialog';
import { EmptyState, LoadingState } from './states';
import { Icon } from './icon';
import { SmartImage } from './smart-image';
import { DetailModal } from './detail-modal';
import {
  db,
  clearAllFavorites,
  removeFavorite,
  restoreFavorite,
  MAX_FAVORITES,
  type FavoriteEntry,
} from '@/lib/db';
import { cn, formatRelativeTime } from '@/lib/utils';
import { useToast } from './toast';
import { resolveSource, useAppStore } from '@/lib/store';
import type { SearchResultItem } from '@/lib/types';

/**
 * 点播收藏面板（IndexedDB 实时查询）。
 * 与观看历史同原则：只存元数据，不存剧集 URL；点击条目打开详情弹窗，
 * 播放前由详情弹窗按需重新拉取剧集详情。
 * 破坏性操作分级：清空全部走确认弹窗，删除单条支持撤销。
 */

/** 未搜索时列表默认展示的条数（DB 实存 MAX_FAVORITES 条，其余靠搜索查阅） */
const VISIBLE_LIMIT = 50;

export function FavoritesPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  // 全量读取（上限即 DB 淘汰上限）：默认只渲染最近若干条，搜索时覆盖更早的记录
  const favorites = useLiveQuery(
    () => db.favorites.orderBy('timestamp').reverse().limit(MAX_FAVORITES).toArray(),
    [open]
  );
  const { toast } = useToast();
  const [confirmClear, setConfirmClear] = useState(false);
  const [query, setQuery] = useState('');
  const [detailItem, setDetailItem] = useState<SearchResultItem | null>(null);

  // 关闭后重置搜索词：下次打开回到完整列表，不残留上次的过滤状态
  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const keyword = query.trim().toLowerCase();
  const visible = useMemo(() => {
    const all = favorites ?? [];
    if (!keyword) return all.slice(0, VISIBLE_LIMIT);
    return all.filter((f) => f.title.toLowerCase().includes(keyword));
  }, [favorites, keyword]);

  const total = favorites?.length ?? 0;

  return (
    <>
      <Drawer
        open={open}
        onClose={onClose}
        title="我的收藏"
        width="max-w-lg"
        // 搜索框放在固定副标题栏：收藏较多时滚动列表仍可随时改关键字
        subheader={
          total > 0 ? (
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Icon
                  name="search"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-faint pointer-events-none"
                />
                <input
                  type="text"
                  className="w-full h-9 pl-8 pr-8 rounded-lg border border-line bg-chip text-sm text-content placeholder:text-faint focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/40"
                  placeholder="搜索收藏..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="搜索收藏"
                />
                {query && (
                  <button
                    type="button"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-faint hover:text-content hover:bg-hover transition-colors"
                    onClick={() => setQuery('')}
                    aria-label="清空搜索"
                  >
                    <Icon name="close" className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <button
                className="shrink-0 px-2 py-1.5 rounded-md text-xs text-faint hover:text-danger hover:bg-hover transition-colors"
                onClick={() => setConfirmClear(true)}
              >
                清空收藏
              </button>
            </div>
          ) : undefined
        }
      >
        {!favorites ? (
          <LoadingState />
        ) : total === 0 ? (
          <EmptyState variant="plain" title="暂无收藏" description="在影片卡片或详情页点爱心即可收藏" />
        ) : visible.length === 0 ? (
          <EmptyState variant="plain" title={`没有匹配「${query.trim()}」的收藏`} />
        ) : (
          <>
            {!keyword && total > VISIBLE_LIMIT && (
              <p className="text-xs text-faint mb-2">
                共 {total} 条收藏，仅显示最近 {VISIBLE_LIMIT} 条，可用上方搜索查找更早的收藏
              </p>
            )}
            <ul className="space-y-2">
              {visible.map((item) => (
                <FavoriteItem key={item.id} item={item} onOpen={setDetailItem} />
              ))}
            </ul>
          </>
        )}

        {/* 重操作：清空不可撤销，先确认并说明数量 */}
        <ConfirmDialog
          open={confirmClear}
          danger
          title="清空全部收藏？"
          message={favorites ? `将删除 ${favorites.length} 条收藏，此操作不可撤销。` : undefined}
          confirmLabel="清空"
          onCancel={() => setConfirmClear(false)}
          onConfirm={() => {
            void clearAllFavorites().then(() => toast('收藏已清空', 'success'));
            setConfirmClear(false);
          }}
        />
      </Drawer>

      {/* 点击条目打开的详情弹窗：收藏只存元数据，剧集详情在这里按需重新拉取 */}
      <DetailModal item={detailItem} onClose={() => setDetailItem(null)} />
    </>
  );
}

function FavoriteItem({ item, onOpen }: { item: FavoriteEntry; onOpen: (item: SearchResultItem) => void }) {
  // 精确订阅：整份 useAppStore() 会让每条收藏在任意 store 变化时重渲染
  const imageProxyMode = useAppStore((s) => s.imageProxyMode);
  const customImageProxy = useAppStore((s) => s.customImageProxy);
  const customAPIs = useAppStore((s) => s.customAPIs);
  const envSources = useAppStore((s) => s.envSources);
  const { toast } = useToast();
  const [imgFailed, setImgFailed] = useState(false);
  const source = resolveSource({ customAPIs, envSources }, item.sourceKey);

  const openDetail = () => {
    onOpen({
      sourceKey: item.sourceKey,
      sourceName: item.sourceName,
      vodId: item.vodId,
      name: item.title,
      pic: item.pic,
      typeName: item.typeName,
      year: item.year,
      area: item.area,
      remarks: item.remarks,
      sourceUrl: source?.url,
    });
  };

  const remove = () => {
    void removeFavorite(item.id).then(() => {
      // 轻操作：给撤销窗口，恢复时按原时间戳写回
      toast('已取消收藏', 'info', {
        action: {
          label: '撤销',
          onClick: () => {
            void restoreFavorite(item).then(() => toast('已恢复收藏', 'success'));
          },
        },
      });
    });
  };

  return (
    <li className="relative group">
      <button
        type="button"
        onClick={openDetail}
        className="block w-full text-left bg-card hover:bg-hover rounded-lg p-3 pr-10 transition-colors"
      >
        <div className="flex items-center gap-3">
          {item.pic && !imgFailed ? (
            <SmartImage
              url={item.pic}
              mode={imageProxyMode}
              customProxy={customImageProxy}
              alt=""
              className="w-10 h-14 object-cover rounded bg-chip"
              onExhausted={() => setImgFailed(true)}
            />
          ) : (
            <div className="w-10 h-14 rounded bg-chip flex items-center justify-center shrink-0">
              <svg className="w-4 h-4 text-faint" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 4v16m10-16v16M7 8h10M7 12h10" />
              </svg>
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium text-content truncate">{item.title}</div>
            <div className="text-xs text-faint mt-0.5 flex items-center gap-1.5 flex-wrap">
              {item.typeName && <span>{item.typeName}</span>}
              {item.year && <span>· {item.year}</span>}
              {item.area && <span>· {item.area}</span>}
              <span>· {formatRelativeTime(item.timestamp)}</span>
            </div>
            {item.remarks && <div className="text-xs text-muted mt-0.5 truncate">{item.remarks}</div>}
          </div>
        </div>
      </button>
      <button
        className={cn(
          'absolute right-2 top-2 p-2 rounded-full text-faint hover:text-danger',
          'opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity'
        )}
        aria-label="取消收藏"
        title="取消收藏（可在提示中撤销）"
        onClick={remove}
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </li>
  );
}
