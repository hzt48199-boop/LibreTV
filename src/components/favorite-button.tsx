'use client';

import { useLiveQuery } from 'dexie-react-hooks';
import type { KeyboardEvent, MouseEvent } from 'react';
import { db, favoriteIdOf, toggleFavorite, type FavoriteEntry } from '@/lib/db';
import type { SearchResultItem } from '@/lib/types';
import { useToast } from './toast';
import { Icon } from './icon';
import { cn } from '@/lib/utils';

/**
 * 点播收藏切换按钮：搜索卡片、详情弹窗共用同一份逻辑。
 * - icon 版：爱心图标，已收藏为红色实心（卡片用）；
 * - text 版：爱心 +「收藏 / 已收藏」文案（详情弹窗用）。
 * 放在可点击卡片内时，点击与键盘事件均不冒泡，不会触发卡片本身的打开详情。
 */
export function FavoriteButton({
  item,
  variant = 'icon',
  className,
}: {
  item: SearchResultItem;
  variant?: 'icon' | 'text';
  className?: string;
}) {
  const { toast } = useToast();
  // 精确订阅单条收藏：只有这部影片的收藏状态变化时才重渲染
  const favorited = useLiveQuery(
    () => db.favorites.get(favoriteIdOf(item.sourceKey, item.vodId)),
    [item.sourceKey, item.vodId]
  );

  const toggle = async (e: MouseEvent<HTMLButtonElement> | KeyboardEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const entry: Omit<FavoriteEntry, 'id' | 'timestamp'> = {
      sourceKey: item.sourceKey,
      sourceName: item.sourceName,
      vodId: item.vodId,
      title: item.name,
      pic: item.pic,
      typeName: item.typeName,
      year: item.year,
      area: item.area,
      remarks: item.remarks,
    };
    const nowFavorited = await toggleFavorite(entry).catch(() => null);
    if (nowFavorited === null) {
      toast('收藏失败，请重试', 'error');
      return;
    }
    toast(nowFavorited ? '已收藏' : '已取消收藏', 'success');
  };

  // 放在外层 role=button 卡片内时：Enter/Space 的 keydown 会冒泡到卡片触发打开，
  // 必须先拦住（展开的源列表行就是这么处理的）。
  const stopCardActivation = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ') e.stopPropagation();
  };

  const isFav = !!favorited;

  if (variant === 'text') {
    return (
      <button
        type="button"
        className={cn('btn-ghost btn-sm shrink-0', isFav && 'text-red-500 dark:text-red-400', className)}
        aria-label={isFav ? '取消收藏' : '收藏'}
        aria-pressed={isFav}
        title={isFav ? '取消收藏' : '收藏'}
        onClick={toggle}
        onKeyDown={stopCardActivation}
      >
        <Icon name="heart" filled={isFav} className="w-4 h-4" />
        {isFav ? '已收藏' : '收藏'}
      </button>
    );
  }

  return (
    <button
      type="button"
      className={cn(
        'p-1.5 rounded-full transition-colors shrink-0',
        isFav
          ? 'text-red-500 dark:text-red-400'
          : 'text-faint hover:text-red-500 dark:hover:text-red-400 hover:bg-hover',
        className
      )}
      aria-label={isFav ? '取消收藏' : '收藏'}
      aria-pressed={isFav}
      title={isFav ? '取消收藏' : '收藏'}
      onClick={toggle}
      onKeyDown={stopCardActivation}
    >
      <Icon name="heart" filled={isFav} className="w-5 h-5" />
    </button>
  );
}
