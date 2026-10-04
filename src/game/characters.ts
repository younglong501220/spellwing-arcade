import { CharacterDef } from './types';

export const CHARACTERS: CharacterDef[] = [
  {
    id: 'marion',
    name: '小魔女 瑪莉安',
    englishName: 'Marion',
    title: '飛天掃把與星光使魔',
    speed: 5.4,
    shotPower: 4,
    bombDuration: 120,
    color: '#f43f5e', // rose-500
    accentColor: '#fb7185',
    description: '身手敏捷的小魔女，擅長星光魔法彈幕與使魔自動追蹤。蓄力技為貫穿全場的高能星軌砲。',
    chargeSkillName: '星之軌道砲 (Star Orbit Laser)',
    bombSkillName: '糖果風暴結界 (Candy Star Storm)'
  },
  {
    id: 'valnus',
    name: '鋼鐵巨神 瓦納斯',
    englishName: 'Valnus',
    title: '古代蒸氣魔導兵器',
    speed: 4.2,
    shotPower: 5,
    bombDuration: 140,
    color: '#f97316', // orange-500
    accentColor: '#fb923c',
    description: '古代帝國製造的高出力蒸氣機器人。擁有高威力的蒸氣重砲與大範圍火箭飛拳。',
    chargeSkillName: '火箭飛拳衝擊 (Rocket Iron Fist)',
    bombSkillName: '蒸氣熱核爆破 (Steam Supernova)'
  },
  {
    id: 'alucard',
    name: '吸血鬼 阿魯卡特',
    englishName: 'Alucard',
    title: '夜之眷屬與血之鐮刀',
    speed: 4.8,
    shotPower: 4,
    bombDuration: 110,
    color: '#a855f7', // purple-500
    accentColor: '#c084fc',
    description: '冷酷的貴族吸血鬼魔導士，釋放暗影蝙蝠群與月牙光刃。大招引發全螢幕黑夜日蝕封印。',
    chargeSkillName: '血色十字貫殺 (Blood Cross Lance)',
    bombSkillName: '月蝕暗夜滅殺 (Midnight Eclipse)'
  },
  {
    id: 'yuannang',
    name: '修行仙人 雲南',
    englishName: 'Yuan Nang',
    title: '降妖伏魔之空行者',
    speed: 4.5,
    shotPower: 5,
    bombDuration: 130,
    color: '#10b981', // emerald-500
    accentColor: '#34d399',
    description: '操縱佛珠念力與真龍法相的修行者，彈道厚重密集。蓄力技可召喚降魔神龍昇天突擊。',
    chargeSkillName: '降魔金龍昇天 (Ascending Golden Dragon)',
    bombSkillName: '萬象曼陀羅陣 (Heavenly Mandala)'
  }
];

export function getCharacterById(id: string): CharacterDef {
  return CHARACTERS.find(c => c.id === id) || CHARACTERS[0];
}
