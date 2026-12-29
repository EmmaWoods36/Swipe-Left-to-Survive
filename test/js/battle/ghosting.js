// Ghosting: mid-fight, a fighter can vanish (left on read) and a little ghost stands in
// their place for a turn or two. Hits on a ghost land at half strength, and they come back
// out of nowhere like nothing happened.
// Story mode: only red flags (and bosses, except The Pattern) can ghost. Amy, green flags
// and supports never do. Arcade (Versus): anyone can, Amy included.
export const GHOST_ART = 'test/assets/vfx/misc/ghost.webp';

const pick = a => a[Math.floor(Math.random() * a.length)];

export const GHOST_LINES = {
  leave: [
    ['{n} left you on read. 👻', '{n}に既読スルーされた。👻'],
    ['{n} vanished mid-fight. Classic.', '{n}、戦闘中に消えた。お約束。'],
    ['{n} has gone quiet. Very quiet.', '{n}が静かになった。とても静かに。'],
    ['{n} said “brb” and simply did not.', '{n}「ちょっと待って」→ 戻ってこない。']
  ],
  silence: [
    ['Seen 2:14 AM.', '既読 2:14'],
    ['…typing… (stopped typing)', '…入力中…（入力をやめた）'],
    ['No reply. Not even a “lol”.', '返信なし。「笑」すらない。'],
    ['{n} watched your story, though.', 'でも{n}はストーリーは見てる。']
  ],
  back: [
    ['{n}: “hey stranger 😏”', '{n}「久しぶり😏」'],
    ['{n}: “sorry, been super busy”', '{n}「ごめん、めっちゃ忙しくて」'],
    ['{n}: “u up?” — three days later', '{n}「起きてる？」— 3日後'],
    ['{n} reappeared like nothing happened.', '{n}、何事もなかったかのように再登場。']
  ],
  hitGhost: ['Swinging at a read receipt · ½', '既読に向かってパンチ · ½']
};

export function ghostLine(kind, name, ja){
  const l = pick(GHOST_LINES[kind]);
  return (ja ? l[1] : l[0]).replaceAll('{n}', name);
}
