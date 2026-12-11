import { FUKUTOSHIN, TOBU_HIBIYA } from './through-groups.mjs'

// 京葉線・埼玉県内・東武東上線・西武池袋線・西武新宿線
export const northWestEdges = [
  ['tokyo', 'maihama', 15, ['JR京葉線']],
  ['maihama', 'kaihinmakuhari', 17, ['JR京葉線']],
  ['kaihinmakuhari', 'chiba', 7, ['JR京葉線']],
  ['chiba', 'tsudanuma', 10, ['JR総武線快速']],

  ['omiya', 'urawa', 8, ['JR京浜東北線', 'JR上野東京ライン']],
  ['urawa', 'akabane', 12, ['JR京浜東北線']],
  ['omiya', 'akabane', 20, ['JR京浜東北線', 'JR湘南新宿ライン']],
  ['omiya', 'ikebukuro', 26, ['JR埼京線']],
  ['kawagoe', 'omiya', 16, ['JR川越線']],
  ['kawagoe', 'ikebukuro', 30, ['東武東上線', 'JR川越線'], FUKUTOSHIN],
  ['kawagoe', 'wakoshi', 24, ['東武東上線'], FUKUTOSHIN],
  ['kawagoe', 'shiki', 20, ['東武東上線'], FUKUTOSHIN],
  ['wakoshi', 'shiki', 5, ['東武東上線'], FUKUTOSHIN],
  ['wakoshi', 'asakadai', 8, ['東武東上線'], FUKUTOSHIN],
  ['asakadai', 'shiki', 3, ['東武東上線'], FUKUTOSHIN],
  ['asakadai', 'ikebukuro', 22, ['東武東上線'], FUKUTOSHIN],
  ['ikebukuro', 'wakoshi', 20, ['東京メトロ副都心線', '東武東上線'], FUKUTOSHIN],
  ['ikebukuro', 'shibuya', 16, ['東京メトロ副都心線'], FUKUTOSHIN],
  ['ikebukuro', 'tokorozawa', 26, ['西武池袋線'], FUKUTOSHIN],
  ['takadanobaba', 'tokorozawa', 32, ['西武新宿線']],
  ['takadanobaba', 'shinjuku', 5, ['JR山手線']],
  ['takadanobaba', 'ikebukuro', 9, ['JR山手線']],
  ['kawaguchi', 'akabane', 6, ['JR京浜東北線']],
  ['soka', 'kitasenju', 15, ['東武スカイツリーライン'], TOBU_HIBIYA],
]
