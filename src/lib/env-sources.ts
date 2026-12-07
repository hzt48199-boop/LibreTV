import type { SourceConfig } from './types';

/**
 * 部署者通过 DEFAULT_SOURCES 环境变量预置的采集站。
 * 格式为 JSON 数组：[{"name":"源名","url":"https://.../api.php/provide/vod","detail":"https://...","isAdult":false}]
 * 解析失败时告警并整体忽略，不影响站点运行。
 */
/**
 * 内置成人采集站（部署者预置，随代码发布，不依赖 DEFAULT_SOURCES）。
 * 全部标记 isAdult：成人内容过滤开启时不可选、不可搜；关闭后显示 (18+) 标记。
 * 今早已逐个验过：SSIS 精确码搜索均能返回结果与播放地址。
 * 2026-12-07 新增 jp98：成人 AI 短剧采集站（总量 7,452），黄果短剧与橙果短剧
 * 两家均无自家 CMS 端点，其成人向 AI 短剧均收录于此；已逐标题验过——
 * 黄果《双生劫》《选妃宴上，太子夜夜春》《金麟岂是池中物》等、橙果《神瞳觉醒 第一季》
 * 《秘密私教课》《母上攻略》《我的岳母苏沛真》等均精确命中，详情 vod_content 与
 * 两家官方剧情一致、vod_play_url 含可播 m3u8（98jpm3u8.vip）。因两家内容同属
 * 这一端点，代码按 URL 去重，同一端点只保留一条预置，源名同时注明两家。
 */
const BUILTIN_ADULT_VOD_SOURCES: SourceConfig[] = [
  { key: 'env_builtin_jkun', name: 'jkun资源', url: 'https://jkunzyapi.com/api.php/provide/vod', isAdult: true },
  { key: 'env_builtin_souav', name: 'souav资源', url: 'https://api.souavzy.vip/api.php/provide/vod', isAdult: true },
  { key: 'env_builtin_155', name: '155资源', url: 'https://155api.com/api.php/provide/vod', isAdult: true },
  { key: 'env_builtin_hsck', name: 'hsck资源', url: 'https://hsckzy.vip/api.php/provide/vod', isAdult: true },
  { key: 'env_builtin_jp98', name: '黄果·橙果短剧', url: 'https://jp98.vip/api.php/provide/vod', isAdult: true },
];

/**
 * 内置通用点播源（部署者预置，随代码发布，不依赖 DEFAULT_SOURCES）。
 * 覆盖电影 / 电视剧 / 综艺。2026-12-03 逐个实测：哪吒（电影）、跑男（综艺）、狂飙（电视剧）
 * 三词均能返回结果的优先；量子、最大、暴风三词全满。
 */
const BUILTIN_GENERAL_VOD_SOURCES: SourceConfig[] = [
  { key: 'env_builtin_liangzi', name: '量子资源', url: 'https://cj.lziapi.com/api.php/provide/vod', isAdult: false },
  { key: 'env_builtin_zuid', name: '最大资源', url: 'https://api.zuidapi.com/api.php/provide/vod', isAdult: false },
  { key: 'env_builtin_baofeng', name: '暴风资源', url: 'https://bfzyapi.com/api.php/provide/vod', isAdult: false },
  { key: 'env_builtin_feifan', name: '非凡资源', url: 'https://api.ffzyapi.com/api.php/provide/vod', isAdult: false },
  { key: 'env_builtin_wujin', name: '无尽资源', url: 'https://api.wujinapi.net/api.php/provide/vod', isAdult: false },
  { key: 'env_builtin_huya', name: '虎牙资源', url: 'https://www.huyaapi.com/api.php/provide/vod', isAdult: false },
  { key: 'env_builtin_ikun', name: 'ikun', url: 'https://ikunzyapi.com/api.php/provide/vod', isAdult: false },
  { key: 'env_builtin_360', name: '360资源', url: 'https://360zy.com/api.php/provide/vod', isAdult: false },
  { key: 'env_builtin_modu', name: '魔都资源', url: 'https://caiji.moduapi.cc/api.php/provide/vod', isAdult: false },
  { key: 'env_builtin_dytt', name: '电影天堂', url: 'http://caiji.dyttzyapi.com/api.php/provide/vod', isAdult: false },
  { key: 'env_builtin_hongniu', name: '红牛资源', url: 'https://www.hongniuzy2.com/api.php/provide/vod', isAdult: false },
  { key: 'env_builtin_jinying', name: '金鹰', url: 'https://jyzyapi.com/api.php/provide/vod', isAdult: false },
  { key: 'env_builtin_subo', name: '速播', url: 'https://subocaiji.com/api.php/provide/vod', isAdult: false },
  { key: 'env_builtin_guangsu', name: '光速资源', url: 'https://api.guangsuapi.com/api.php/provide/vod', isAdult: false },
  { key: 'env_builtin_lebo', name: '乐播资源', url: 'https://lbapi9.com/api.php/provide/vod', isAdult: false },
  { key: 'env_builtin_maoyan', name: '猫眼资源', url: 'https://api.maoyanapi.top/api.php/provide/vod', isAdult: false },
];

export function getEnvSources(): SourceConfig[] {
  const raw = process.env.DEFAULT_SOURCES;
  let list: SourceConfig[] = [];
  if (raw && raw.trim()) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new Error('必须是 JSON 数组');
      list = parsed.map((item, i) => {
        if (typeof item !== 'object' || item === null) {
          throw new Error(`第 ${i + 1} 项不是对象`);
        }
        const { name, url, detail, isAdult } = item as Record<string, unknown>;
        if (typeof name !== 'string' || !name.trim()) {
          throw new Error(`第 ${i + 1} 项缺少 name`);
        }
        if (typeof url !== 'string' || !/^https?:\/\//.test(url.trim())) {
          throw new Error(`第 ${i + 1} 项的 url 必须以 http:// 或 https:// 开头`);
        }
        return {
          key: `env_${i}`,
          name: name.trim(),
          url: url.trim().replace(/\/+$/, ''),
          detail: typeof detail === 'string' && detail.trim() ? detail.trim() : undefined,
          isAdult: isAdult === true,
        };
      });
    } catch (err) {
      console.warn('[LibreTV] DEFAULT_SOURCES 解析失败，已忽略：', err instanceof Error ? err.message : err);
      list = [];
    }
  }
  for (const builtin of BUILTIN_ADULT_VOD_SOURCES) {
    if (!list.some((item) => item.url === builtin.url)) {
      list.push(builtin);
    }
  }
  for (const builtin of BUILTIN_GENERAL_VOD_SOURCES) {
    if (!list.some((item) => item.url === builtin.url)) {
      list.push(builtin);
    }
  }
  return list;
}
