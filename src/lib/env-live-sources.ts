import type { LiveSourceConfig } from './types';

/**
 * 部署者通过 DEFAULT_LIVE_SOURCES 环境变量预置的直播源（M3U 订阅）。
 * 格式为 JSON 数组：[{"name":"源名","url":"https://.../list.m3u","epg":"https://.../epg.xml.gz"}]
 * 解析失败时告警并忽略环境变量部分，不影响站点运行。模式与 env-sources.ts 对齐。
 */
const BUILTIN_CN_OFFICIAL_LIVE_SOURCE: LiveSourceConfig = {
  key: 'envlive_cn_official',
  name: 'China Official',
  url: 'https://libretv-zhizhi.vercel.app/cn-official-live.m3u',
};

/**
 * 内置 CCTV+卫视直播预置（iptv-org 中国列表，152 台，2026-12-03 复验 HTTP 200）。
 * 只按地址引用上游 M3U，不把整份文件拷进仓库。
 */
const BUILTIN_CCTV_WEISHI_LIVE_SOURCE: LiveSourceConfig = {
  key: 'envlive_cctv_weishi',
  name: 'CCTV+卫视',
  url: 'https://iptv-org.github.io/iptv/countries/cn.m3u',
};

export function getEnvLiveSources(): LiveSourceConfig[] {
  const raw = process.env.DEFAULT_LIVE_SOURCES;
  let list: LiveSourceConfig[] = [];
  if (raw && raw.trim()) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new Error('必须是 JSON 数组');
      list = parsed.map((item, i) => {
        if (typeof item !== 'object' || item === null) {
          throw new Error(`第 ${i + 1} 项不是对象`);
        }
        const { name, url, epg } = item as Record<string, unknown>;
        if (typeof name !== 'string' || !name.trim()) {
          throw new Error(`第 ${i + 1} 项缺少 name`);
        }
        if (typeof url !== 'string' || !/^https?:\/\//.test(url.trim())) {
          throw new Error(`第 ${i + 1} 项的 url 必须以 http:// 或 https:// 开头`);
        }
        return {
          key: `envlive_${i}`,
          name: name.trim(),
          url: url.trim().replace(/\/+$/, ''),
          epg: typeof epg === 'string' && epg.trim() ? epg.trim() : undefined,
        };
      });
    } catch (err) {
      console.warn('[LibreTV] DEFAULT_LIVE_SOURCES 解析失败，已忽略：', err instanceof Error ? err.message : err);
      list = [];
    }
  }
  if (!list.some((item) => item.url === BUILTIN_CN_OFFICIAL_LIVE_SOURCE.url)) {
    list.push(BUILTIN_CN_OFFICIAL_LIVE_SOURCE);
  }
  if (!list.some((item) => item.url === BUILTIN_CCTV_WEISHI_LIVE_SOURCE.url)) {
    list.push(BUILTIN_CCTV_WEISHI_LIVE_SOURCE);
  }
  return list;
}
