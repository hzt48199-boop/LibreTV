import { NextResponse } from 'next/server';

/**
 * 合法点播源：公共领域经典电影（Internet Archive 托管）。
 * 实现苹果 CMS（MacCMS）videolist 接口子集，供本站点播源调用。
 * 片目均为美国公共领域作品（版权未续期或已过期），播放地址为 Archive.org 直链。
 */

type Film = {
  id: number;
  name: string;
  english: string;
  year: string;
  typeName: string;
  director: string;
  actor: string;
  desc: string;
  pic: string;
  playUrl: string;
};

const FILMS: Film[] = [
  {
    id: 1,
    name: '活死人之夜',
    english: 'Night of the Living Dead',
    year: '1968',
    typeName: '恐怖',
    director: 'George A. Romero',
    actor: 'Duane Jones, Judith O\'Dea',
    desc: '七个陌生人躲进乡间农舍，抵御复活的死者。开创现代僵尸片的经典之作。',
    pic: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/24/Night_of_the_Living_Dead_%281968%29.webm/960px-Night_of_the_Living_Dead_%281968%29.webm.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo',
    playUrl: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/2/24/Night_of_the_Living_Dead_%281968%29.webm/Night_of_the_Living_Dead_%281968%29.webm.480p.vp9.webm',
  },
  {
    id: 2,
    name: '谜中谜',
    english: 'Charade',
    year: '1963',
    typeName: '悬疑',
    director: 'Stanley Donen',
    actor: 'Cary Grant, Audrey Hepburn',
    desc: '丈夫被杀后，Regina 回到巴黎，发现自己被三名罪犯盯上，追逐一笔失踪的巨款。',
    pic: 'https://archive.org/services/img/CaryGrant',
    playUrl: 'https://archive.org/download/CaryGrant/CG%201963%2012%20Charade.ia.mp4',
  },
  {
    id: 3,
    name: '女友礼拜五',
    english: 'His Girl Friday',
    year: '1940',
    typeName: '喜剧',
    director: 'Howard Hawks',
    actor: 'Cary Grant, Rosalind Russell',
    desc: '报社编辑想尽办法留住头牌记者兼前妻，节奏飞快的经典 screwball 喜剧。',
    pic: 'https://archive.org/services/img/CaryGrant',
    playUrl: 'https://archive.org/download/CaryGrant/CG%201940%2001%20His%20Girl%20Friday.ia.mp4',
  },
  {
    id: 4,
    name: '潘妮小夜曲',
    english: 'Penny Serenade',
    year: '1941',
    typeName: '剧情',
    director: 'George Stevens',
    actor: 'Cary Grant, Irene Dunne',
    desc: '一对夫妻通过一张张唱片回忆婚姻中的悲欢。',
    pic: 'https://archive.org/services/img/CaryGrant',
    playUrl: 'https://archive.org/download/CaryGrant/CG%201941%2004%20Penny%20Serenade.ia.mp4',
  },
  {
    id: 5,
    name: '将军号',
    english: 'The General',
    year: '1926',
    typeName: '喜剧',
    director: 'Buster Keaton, Clyde Bruckman',
    actor: 'Buster Keaton',
    desc: '南北战争期间，火车司机孤身追回被北军劫走的机车。默片时代最伟大的喜剧之一。',
    pic: 'https://archive.org/services/img/The_General_Buster_Keaton',
    playUrl: 'https://archive.org/download/The_General_Buster_Keaton/The_General.mp4',
  },
  {
    id: 6,
    name: '鬼屋',
    english: 'House on Haunted Hill',
    year: '1959',
    typeName: '恐怖',
    director: 'William Castle',
    actor: 'Vincent Price, Carol Ohmart',
    desc: '百万富翁邀请五人到鬼屋过夜，活到天亮者得一万美元。',
    pic: 'https://archive.org/services/img/HouseOnHauntedHill720p',
    playUrl: 'https://archive.org/download/HouseOnHauntedHill720p/houseonhauntedhill.mp4',
  },
  {
    id: 7,
    name: '外星九号计划',
    english: 'Plan 9 from Outer Space',
    year: '1959',
    typeName: '科幻',
    director: 'Edward D. Wood Jr.',
    actor: 'Gregory Walcott, Tor Johnson',
    desc: '外星人复活死者入侵地球。影史最著名的烂片之王。',
    pic: 'https://archive.org/services/img/plan-9-from-outer-space',
    playUrl: 'https://archive.org/download/plan-9-from-outer-space/plan-9-from-outer-space.mp4',
  },
  {
    id: 8,
    name: '诺斯费拉图',
    english: 'Nosferatu',
    year: '1922',
    typeName: '恐怖',
    director: 'F. W. Murnau',
    actor: 'Max Schreck, Gustav von Wangenheim',
    desc: '吸血鬼奥洛克伯爵来到小镇。德国表现主义默片经典。',
    pic: 'https://archive.org/services/img/Nosferatu1922',
    playUrl: 'https://archive.org/download/Nosferatu1922/Nosferatu.mp4',
  },
];

function toVod(film: Film, detail: boolean) {
  const base: Record<string, unknown> = {
    vod_id: film.id,
    vod_name: `${film.name} ${film.english}`,
    vod_pic: film.pic,
    type_name: film.typeName,
    vod_year: film.year,
    vod_area: '美国',
    vod_remarks: '公共领域',
    vod_director: film.director,
    vod_actor: film.actor,
  };
  if (detail) {
    base.vod_content = film.desc;
    base.vod_play_from = 'archive';
    base.vod_play_url = `正片$${film.playUrl}`;
  }
  return base;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const ids = searchParams.get('ids');
  const wd = (searchParams.get('wd') ?? '').trim().toLowerCase();

  let films = FILMS;
  if (ids) {
    const wanted = new Set(ids.split(',').map((s) => s.trim()));
    films = FILMS.filter((f) => wanted.has(String(f.id)));
    return NextResponse.json({
      code: 1,
      msg: '数据列表',
      page: 1,
      pagecount: 1,
      limit: films.length,
      total: films.length,
      list: films.map((f) => toVod(f, true)),
    });
  }

  if (wd) {
    films = FILMS.filter(
      (f) =>
        f.name.toLowerCase().includes(wd) ||
        f.english.toLowerCase().includes(wd) ||
        f.typeName.includes(wd),
    );
  }

  return NextResponse.json({
    code: 1,
    msg: '数据列表',
    page: 1,
    pagecount: 1,
    limit: films.length,
    total: films.length,
    class: [
      { type_id: 1, type_name: '恐怖' },
      { type_id: 2, type_name: '喜剧' },
      { type_id: 3, type_name: '悬疑' },
      { type_id: 4, type_name: '剧情' },
      { type_id: 5, type_name: '科幻' },
    ],
    list: films.map((f) => toVod(f, false)),
  });
}
