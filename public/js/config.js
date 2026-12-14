/**
 * 产品身份配置 —— 改这里，全站文案跟着变。
 * ------------------------------------------------------------------
 * 名字、副标题、标语都还可能变，所以一律从这里读，不要在页面里写死。
 * 修改后刷新页面即可生效；首页的 <title> 与 meta 描述也会在启动时按此覆盖。
 *
 * 当前值：
 *   name  —— 暂用「论衡」，占位，等定名后直接替换
 *   tagline / slogan —— 空字符串表示不显示；有值时才渲染
 *
 * 注意：name 会出现在这些地方——页头品牌名、页脚、规则页正文、
 *      复制出来的引用文本末尾、页面标题。改一处即可。
 */

export const BRAND = {
  name: '论衡',
  /** 品牌字形，显示在页头方块里；留空则取 name 的第一个字 */
  mark: '',
  /** 英文名（可选） */
  english: 'Lunheng',
  /** 两字母缩写（可选） */
  abbr: 'LH',
  /** 页头副标题（可选，空则不显示） */
  tagline: '结构化辩论评估',
  /** 标语（可选，空则不显示） */
  slogan: '',
  /** 页面描述，用于 <meta name="description"> 与社交分享 */
  description: '结构化辩论场：双方按五步检查论述中的语义、事实、逻辑、论辩与伦理问题，用可回答的提问代替互相贴标签。',
  /** 谬误库在界面上的叫法：等术语统一后可改成「问题库」等 */
  libraryLabel: '谬误库',
  /** 条目统称：等第 3 节命名定了再改 */
  itemLabel: '谬误',
  /** 页脚说明 */
  footerNote: '高保真交互原型 · 数据保存在本机浏览器',
};

/** 兼容缺省值：名字改了但忘了填 mark / abbr 也能正常显示 */
export function brandMark() {
  return BRAND.mark || BRAND.name.slice(0, 1);
}

export function brandAbbr() {
  return BRAND.abbr || BRAND.english.replace(/[^a-z]/gi, '').slice(0, 2).toUpperCase() || brandMark();
}

/**
 * 标语候选池 —— 还没定，所以先留在这里。
 * 约定：数组第一个是当前启用的标语；清空数组或第一个为空字符串，则界面不显示标语。
 * 想换标语：调整顺序即可，不用改页面。
 */
export const SLOGANS = [];

export function activeSlogan() {
  return (SLOGANS[0] || '').trim() || BRAND.slogan;
}

/** 副标题优先显示标语；没有标语时才回退到 tagline */
export function headerSub() {
  return activeSlogan() || BRAND.tagline;
}

/** 引用文本末尾的出处，避免在生成文案里硬编码名字 */
export function brandSignature() {
  return `出自${BRAND.name}`;
}

/** 应用页面标题 */
export function pageTitle(section = '') {
  const sub = activeSlogan() || BRAND.tagline;
  if (section) return `${section} · ${BRAND.name}`;
  return sub ? `${BRAND.name} · ${sub}` : BRAND.name;
}
