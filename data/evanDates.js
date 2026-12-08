// Evan, "the guy who seems normal". He shows up right when Amy tries to delete
// LoveLoop, looking like a green flag. Three dates (restaurant, bar, beach, any
// order). Each one is lovely, with one tiny thing that's slightly off. On the
// third date he says the quiet part out loud, Amy goes "yup, there it is", and
// the mask comes off: date battle.
const E = (en, ja) => ({character:'normal_fake', speaker:{en:'Evan', ja:'エヴァン'}, text:{en, ja}});
const A = (en, ja) => ({character:'amy', speaker:{en:'Amy', ja:'エイミー'}, text:{en, ja}});

export const EVAN_DATE_BG = {restaurant:'restaurantNight', bar:'barNight', beach:'beachSunset'};
export const EVAN_DATE_PLACES = {
  restaurant: ['Dinner', 'ディナー', '🍝'],
  bar: ['Drinks', 'バー', '🍸'],
  beach: ['Sunset walk', '夕暮れの散歩', '🌅']
};

export const EVAN_DATES = {
  restaurant: [
    E('I hope this place is okay. I read like forty reviews. I wanted tonight to be perfect.', 'この店で大丈夫だといいな。レビューを40件くらい読んだんだ。今夜は完璧にしたくて。'),
    A('(He pulled my chair out. He asked about my day and actually listened. Who is this man?)', '（椅子を引いてくれた。今日のことを聞いて、ちゃんと聞いてくれた。この人、何者？）'),
    E('Oh, I already ordered for you. The salmon. You looked like a salmon person.', 'あ、もう君の分も頼んでおいたよ。サーモン。サーモンが好きそうな顔してたから。'),
    A('…I’m allergic to fish.', '……魚アレルギーなんだけど。'),
    E('Oh my gosh, my bad! Waiter, she’ll have the chicken. I’m usually really good at reading people.', 'うわ、ごめん！すみません、彼女はチキンで。普段は人を読むの得意なんだけどな。'),
    A('(He laughed it off. It was a tiny thing. Probably nothing.)', '（彼は笑って流した。小さなこと。たぶん、何でもない。）')
  ],
  bar: [
    E('I don’t really drink, but I wanted to see your world. This place is cute. Very you.', 'あまり飲まないんだけど、君の世界を見たくて。いい店だね。君っぽい。'),
    A('(My phone buzzed on the bar.)', '（カウンターの上でスマホが鳴った。）'),
    E('Who’s Malik?', 'マリクって誰？'),
    A('My best friend since college.', '大学からの親友。'),
    E('Cool, cool! I love that you have guy friends. I’m very secure. Honestly, I’m super secure.', 'いいね、いいね！男友達がいるの、いいと思う。俺、すごく余裕あるから。マジで、余裕ある。'),
    A('(He said “secure” four more times that night. He tipped 25% and texted when he got home. He’s normal. He’s so normal.)', '（その夜、彼は「余裕ある」をあと4回言った。チップは25%、帰ったら連絡もくれた。普通。すごく普通。）')
  ],
  beach: [
    E('Sunsets are just better with someone, you know?', '夕日って、誰かと見るほうがいいよね。'),
    E('Can I be honest? You’d look amazing with your hair straight. I’m just brutally honest. It’s a compliment.', '正直に言っていい？髪をストレートにしたら最高だと思う。俺、正直すぎるだけ。褒め言葉だよ。'),
    A('…My hair is fine.', '……私の髪は、このままでいいの。'),
    E('Totally! Forget I said it. You’re perfect. Almost.', 'もちろん！今のは忘れて。君は完璧だよ。ほぼね。'),
    A('(He laughed. I laughed too, a second late.)', '（彼が笑った。私も一拍遅れて笑った。）'),
    A('(Almost.)', '（ほぼ。）')
  ]
};

// Date 3, wherever it is: the quiet part, out loud.
export const EVAN_REVEAL = [
  E('Amy, I really like you. So I’m going to be brutally honest, because that’s who I am.', 'エイミー、本当に好きなんだ。だから正直に言うね。それが俺だから。'),
  E('Once we’re official, you should delete LoveLoop. And maybe take a break from Malik. And the group chat. They’re a lot. I’m just looking out for you.', '付き合ったら、LoveLoopは消してね。あとマリクとも少し距離置いて。グループチャットも。あの人たち、ちょっと多いよ。君のためを思って言ってるだけ。'),
  E('Also, I made a list of things you could work on. It’s in my Notes app. Don’t be weird about it. Every girl I’ve dated needed a list.', 'あと、君が直せるところをリストにしといた。メモアプリに入ってる。変に受け取らないで。今まで付き合った子はみんなリストが必要だったから。'),
  A('(…Yup. There it is.)', '（……はい、出ました。）'),
  A('The salmon. The “very secure.” The “almost.” Three tiny things I talked myself out of, Evan. That’s not a vibe. That’s a pattern.', 'サーモン。「余裕ある」。「ほぼ」。自分に言い聞かせて流した小さなことが3つ。エヴァン、それは相性じゃない。パターンだよ。'),
  E('Wow. I’m literally the nicest guy you’ve ever met, and THIS is how you treat me? This is why women end up alone.', 'はあ？俺は君が会った中で一番いい男だよ。それでこの扱い？だから女は一人になるんだよ。'),
  A('And there goes the mask.', 'ほら、仮面が落ちた。')
];

export const EVAN_AFTER = {
  1: ['Evan walked Amy to her door, didn’t try anything, and texted “Home safe? 🙂” ten minutes later. Then again five minutes after that. Date 1 of 3.',
      'エヴァンは玄関まで送ってくれて、何もせずに帰り、10分後に「無事着いた？🙂」と連絡をくれた。その5分後にもう一回。デート 1/3。'],
  2: ['A really nice night. Mostly. Evan already asked what she’s doing next weekend. And the weekend after that. Date 2 of 3.',
      'すごくいい夜だった。だいたいは。エヴァンはもう来週末の予定を聞いてきた。その次の週末も。デート 2/3。']
};

// What Amy remembers when she's too tired to keep swiping (the red flags she's beaten)
export const RECAPS = {
  preference: ['a guy who said I look like Beyoncé four times in one appetizer', '前菜の間に4回「ビヨンセ似」って言った男'],
  house_date: ['a man whose idea of a date was his couch', 'デート＝自分のソファーだと思ってる男'],
  demon: ['one who wanted me to fight his demons for free', '自分の悪魔とタダで戦わせようとした男'],
  broke_dreamer: ['one who asked me to invest in his mixtape', 'ミックステープへの投資を頼んできた男'],
  millionaire: ['a “low-key millionaire” who split the fries', 'ポテトを割り勘にした「隠れ金持ち」'],
  body_bag: ['one who took me to a parking lot. A PARKING LOT', '駐車場に連れて行った男。駐車場に'],
  dark_humor: ['one whose jokes were just threats with a laugh track', '笑い声つきの脅しを冗談と呼ぶ男'],
  old_young: ['a 47-year-old who said I was mature for my age', '「年の割に大人だね」と言う47歳'],
  lucien_reservation_mirage: ['a reservation that never existed', '存在しなかった予約'],
  roman_industry_mystery: ['a man whose job is “classified”', '仕事が「機密」の男'],
  nico_boundary_pusher: ['one who treated “no” like a suggestion', '「ノー」を提案扱いした男'],
  blake_disruptor: ['a date that turned into a pitch deck', 'ピッチ資料になったデート'],
  julian_softboi_savior: ['a softboi who “held space” and took all of it', '「場所を作る」と言って全部取ったソフトボーイ'],
  love_bomber: ['one who planned our wedding in nine days', '9日で結婚式を計画した男'],
  ivy_mercer: ['a poet who answered every three days', '3日に1回しか返信しない詩人'],
  simone_brooks: ['a woman who quizzed me on whether I’m queer enough', '私が十分クィアかクイズしてきた女'],
  camila_reyes: ['a soft launch where I was just a hand in a photo', '写真に手だけ写されたソフトローンチ']
};
