import { conditions } from './simulation.js';
import { marketFull, marketOpen } from './trade.js';

const lines = {
  agriculture: {
    en: ['The lunch baskets are empty. Tap Sunmeadow to help grow more food!', 'Everyone needs lunch. Let’s help the farm at Sunmeadow.'],
    ms: ['Bakul bekal sudah kosong. Ketik Sunmeadow untuk bantu tanam makanan!', 'Semua orang perlu makan. Jom bantu di ladang Sunmeadow!'],
    zh: ['午餐篮空了。点一下阳光田，帮大家多种些食物吧！', '大家都要吃午饭。去阳光田帮帮忙吧！'],
  },
  residential: {
    en: ['The workshop needs more helpers. Build more homes in Hearthside.', 'Timberworks is busy! More homes mean more people can help.'],
    ms: ['Bengkel perlukan bantuan. Bina lebih banyak rumah di Hearthside.', 'Timberworks sibuk! Jika ada rumah lagi, lebih ramai jiran boleh membantu.'],
    zh: ['工坊缺人手。去炉火村多盖几间房吧。', '木工坊好忙！多盖几间房，就会有更多邻居来帮忙。'],
  },
  entertainment: {
    en: ['Even hammers need a rest! Let’s make a place to play at Lantern Green.', 'Our workers look tired. A bit of fun at Lantern Green will help.'],
    ms: ['Tukul pun perlukan cuti! Jom sediakan tempat bermain di Lantern Green.', 'Pekerja nampak letih. Jom bermain di Lantern Green!'],
    zh: ['连小锤子也想放假啦！去灯笼草地给大家找点乐子吧。', '大家有点累了。在灯笼草地玩一会儿，精神就回来啦！'],
  },
  healthcare: {
    en: ['Some neighbours feel sick. Sage has a warm drink for them at Willowrest.', 'Some workers need a rest. A bigger clinic can help more people.'],
    ms: ['Ada jiran yang kurang sihat. Sage sudah sediakan minuman hangat di Willowrest.', 'Ada pekerja yang perlu berehat. Klinik yang lebih besar boleh bantu lebih ramai jiran.'],
    zh: ['有些邻居不太舒服。塞奇在柳荫诊所准备了热饮。', '有些工人需要休息。把柳荫诊所建大一点，就能照顾更多人。'],
  },
  commerce: {
    en: ['The boxes are ready at Coppercross. Tap the market icon to send them.', 'The market is quiet. Wake Coppercross to send the next load.'],
    ms: ['Barang sudah siap di Coppercross. Ketik ikon pasar untuk hantar barang.', 'Pasar sunyi. Kejutkan Coppercross untuk hantar barang lagi.'],
    zh: ['货物准备好了。点一下铜十字集市的图标，把货送出去吧！', '集市安静了。叫醒铜十字集市，就能送出下一批货。'],
  },
  welcome: {
    en: ['Hello, I’m Rowan! Tap a district to wake the people there. Watch them get to work.', 'Visit the woodcutters at Timberworks. Where do the logs go?'],
    ms: ['Hai, saya Rowan! Ketik satu kawasan. Lihat penduduk bangun dan mula bekerja.', 'Lihat penebang kayu di Timberworks. Ke mana agaknya mereka bawa kayu itu?'],
    zh: ['你好，我是罗文！点一下村里的一个地方，看看大家怎么工作。', '去看看木工坊吧。猜猜砍下来的木头会送到哪里？'],
  },
};

export function adviceTopic(state, patients = 0) {
  const { food, workers } = conditions(state);
  if (state.trade.staffed && !marketOpen(state) && (state.trade.cart || marketFull(state))) return 'commerce';
  if (patients) return 'healthcare';
  if (food < .75) return 'agriculture';
  if (workers < .68) return 'residential';
  if (state.stress > .28) return 'entertainment';
  return null;
}

export function advise(topic, preference, previous, random = Math.random) {
  const choices = ['en','ms','zh'].filter(id => id !== previous?.language);
  const language = preference === 'mixed' ? choices[Math.floor(random() * choices.length)] : preference;
  const messages = lines[topic][language];
  const choice = previous?.topic === topic && previous.language === language
    ? (previous.choice + 1) % messages.length : Math.floor(random() * messages.length);
  return { language, choice, topic, message: messages[choice] };
}
