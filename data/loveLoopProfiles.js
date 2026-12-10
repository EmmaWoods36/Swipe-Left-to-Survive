// LoveLoop dating profiles. Everyone on LoveLoop is a red flag, but nobody's
// profile says so. Each profile reads as pretty decent, with small tells
// hidden in it for anyone who reads closely. Their real "red flag title"
// is only revealed when the date turns into a battle.
//
// Not on LoveLoop: Jay (the 2 A.M. Summoner, he's the prologue), the creepy
// coworker (an office event), and the bosses.
//
// Fields: [english, japanese] pairs. {N} = the player's LoveLoop name.
//   age, miles, job, bio, prompts [question, answer] x3, tags, looking,
//   opener (their first message after you match)

export const LOVELOOP_PROFILES = {
  preference: {
    name: ['Connor', 'コナー'], age: 31, miles: 4,
    job: ['Sales Director', '営業部長'],
    bio: ['Well-traveled, open-minded, and endlessly curious about other cultures. Lived in Lisbon for a year. Looking for someone who can teach me something new.',
          '旅好き、オープンマインド、異文化への好奇心が止まらない。リスボンに1年住んでた。新しいことを教えてくれる人を探してます。'],
    prompts: [
      [['My type', '私のタイプ'], ['I know what I like and I’m not ashamed of it.', '好みははっきりしてるし、それを恥じてない。']],
      [['Green flag I look for', '求めるグリーンフラッグ'], ['Someone who’s proud of where they come from.', '自分のルーツに誇りを持ってる人。']],
      [['Best travel story', '最高の旅の思い出'], ['Got called “a little too into it” at a heritage museum. Worth it.', '文化遺産の博物館で「ちょっとハマりすぎ」って言われた。後悔なし。']]
    ],
    tags: [['Travel', '旅行'], ['World Cuisine', '世界の料理'], ['Museums', '博物館'], ['Salsa', 'サルサ']],
    looking: ['Something real', '真剣な関係'],
    opener: ['Hey {N} 😍 Has anyone ever told you that you look exactly like Beyoncé?', 'やあ{N} 😍 ビヨンセにそっくりって言われたことない？']
  },
  house_date: {
    name: ['Terrence', 'テレンス'], age: 29, miles: 1,
    job: ['Logistics Coordinator', '物流コーディネーター'],
    bio: ['Homebody with a big heart. Great cook (microwave certified). I believe the best dates are the ones where you can actually relax.',
          '心の広いインドア派。料理得意（電子レンジ検定）。最高のデートは、本当にくつろげるデートだと思う。'],
    prompts: [
      [['Ideal first date', '理想の初デート'], ['Movie night. You pick the movie, I’ll pick the couch.', '映画ナイト。映画は君が選んで、ソファーは俺が選ぶ。']],
      [['I’m weirdly good at', '妙に得意なこと'], ['Finding the cheapest delivery fee in a 3-mile radius.', '半径5キロで一番安い配送料を見つけること。']],
      [['Financially I am', 'お金に関しては'], ['Smart. Why pay $18 for a cocktail when I have vodka at home?', '賢い。家にウォッカがあるのに、なんで2千円のカクテル払うの？']]
    ],
    tags: [['Netflix', 'Netflix'], ['Cozy Nights', 'まったり夜'], ['Gaming', 'ゲーム'], ['Saving Money', '節約']],
    looking: ['See where it goes', '流れに任せたい'],
    opener: ['heyyy. what you doing tonight? i got snacks 😏', 'おーい。今夜なにしてる？おやつあるよ 😏']
  },
  demon: {
    name: ['Dante', 'ダンテ'], age: 30, miles: 6,
    job: ['Tattoo Artist', 'タトゥーアーティスト'],
    bio: ['Deep feeler. I’ve been through a lot and I’m not afraid to talk about it. Looking for someone patient, strong, and emotionally available.',
          '感情が深いタイプ。いろいろ乗り越えてきたし、それを話すのも怖くない。忍耐強くて、強くて、心を開ける人を探してる。'],
    prompts: [
      [['The way to win me over', '私を落とす方法'], ['Stay. Even when it gets hard. Especially then.', 'そばにいて。つらい時も。特にその時こそ。']],
      [['I’m currently', '今の私は'], ['Fighting some demons. But they don’t stand a chance with the right person.', 'いくつかの悪魔と戦ってる。でも、ふさわしい人がいれば悪魔に勝ち目はない。']],
      [['My love language', '愛の言語'], ['Late-night calls where you just listen.', '黙って聞いてくれる深夜の電話。']]
    ],
    tags: [['Poetry', '詩'], ['Ink', 'タトゥー'], ['Motorcycles', 'バイク'], ['Deep Talks', '深い話']],
    looking: ['My person', '運命の人'],
    opener: ['you have kind eyes. can i tell you something i’ve never told anyone?', '優しい目をしてるね。誰にも言ったことないこと、話してもいい？']
  },
  broke_dreamer: {
    name: ['Joey', 'ジョーイ'], age: 27, miles: 3,
    job: ['Musician / Producer / Entrepreneur', 'ミュージシャン／プロデューサー／起業家'],
    bio: ['Creative soul with big plans. My mixtape drops this summer (for real this time). Looking for a ride-or-die who believes in the vision.',
          'でかい夢を持つクリエイター。ミックステープは今年の夏に出る（今度こそマジで）。ビジョンを信じてくれる相棒を探してる。'],
    prompts: [
      [['In 5 years I’ll be', '5年後の私は'], ['Touring. Grammy speech already written.', 'ツアー中。グラミーのスピーチはもう書いてある。']],
      [['Most spontaneous thing I’ve done', '一番衝動的にしたこと'], ['Quit my job to bet on myself. Still betting.', '自分に賭けて仕事を辞めた。今も賭け中。']],
      [['Let’s split', '割り勘しよう'], ['The bill, the dream, and eventually the royalties.', '会計も、夢も、いつか印税も。']]
    ],
    tags: [['Music', '音楽'], ['Hustle', 'ハッスル'], ['Studio Life', 'スタジオ生活'], ['Manifesting', '引き寄せ']],
    looking: ['A partner in everything', 'すべてのパートナー'],
    opener: ['yo {N}! quick question, you got Venmo? jk jk 😂 (unless)', 'よう{N}！ちょっと聞くけど、送金アプリある？冗談冗談😂（もしかして）']
  },
  millionaire: {
    name: ['Marquis', 'マーカス'], age: 34, miles: 9,
    job: ['Investor (I don’t like to talk about it)', '投資家（あまり話したくない）'],
    bio: ['Low-key. Grounded. Doing well, but money doesn’t define me. I appreciate the finer things and someone who can keep up.',
          '控えめで地に足がついてる。うまくいってるけど、お金で自分は決まらない。上質なものと、ついてこられる人が好き。'],
    prompts: [
      [['Something you should know', '知っておいてほしいこと'], ['I don’t do cheap. Life’s too short.', '安物はやらない。人生は短い。']],
      [['My Sunday', '日曜日の私'], ['Brunch, then checking on my “portfolio.”', 'ブランチ、それから「ポートフォリオ」の確認。']],
      [['Biggest flex', '最大の自慢'], ['I don’t flex. (Watch is Patek, though.)', '自慢はしない。（でも時計はパテック。）']]
    ],
    tags: [['Fine Dining', '高級レストラン'], ['Watches', '腕時計'], ['Crypto', '仮想通貨'], ['Golf', 'ゴルフ']],
    looking: ['Someone classy', '品のある人'],
    opener: ['You seem like you appreciate quality. Dinner? I know the owner. Well, I know OF the owner.', '質の良さがわかる人っぽいね。ディナーどう？オーナーと知り合いなんだ。まあ、知ってはいる。']
  },
  body_bag: {
    name: ['Reggie', 'レジー'], age: 32, miles: 12,
    job: ['Freelance', 'フリーランス'],
    bio: ['Quiet guy. Big true crime fan. I know every back road in this city. Looking for someone adventurous who isn’t scared of the dark.',
          '物静かなタイプ。トゥルークライムの大ファン。この街の裏道は全部知ってる。暗闇を怖がらない冒険好きな人を探してる。'],
    prompts: [
      [['Favorite podcast', '好きなポッドキャスト'], ['Anything where they never found the body.', '遺体が見つからなかった話なら何でも。']],
      [['First date idea', '初デートの案'], ['Scenic drive. I know a spot. Very private.', '景色のいいドライブ。いい場所知ってる。すごく人目につかない。']],
      [['I’m looking for', '探している人'], ['Someone who doesn’t ask too many questions.', 'あまり質問しない人。']]
    ],
    tags: [['True Crime', 'トゥルークライム'], ['Night Drives', '夜のドライブ'], ['Hiking', 'ハイキング'], ['Duct Tape?', 'ガムテ？']],
    looking: ['Adventure', '冒険'],
    opener: ['don’t be scared lol. i’ll pick you up. what’s your address? 🙂', '怖がらないでw 迎えに行くよ。住所は？🙂']
  },
  dark_humor: {
    name: ['Derrick', 'デリック'], age: 28, miles: 5,
    job: ['Comedian (open mic circuit)', 'お笑い芸人（オープンマイク巡り）'],
    bio: ['If you can’t laugh at life, what can you laugh at? I’m funny, I’m honest, and I don’t do “too soon.”',
          '人生を笑えないなら何を笑う？面白くて正直。「まだ早い」なんてネタはない。'],
    prompts: [
      [['Dealbreaker', '絶対ムリなこと'], ['People who can’t take a joke.', '冗談が通じない人。']],
      [['My most controversial opinion', '一番物議を醸す意見'], ['Everything is a joke if you say it with confidence.', '自信持って言えば、何でも冗談になる。']],
      [['We’ll get along if', '気が合う条件'], ['You laugh. Seriously. You have to laugh.', '笑うこと。マジで。笑わなきゃダメ。']]
    ],
    tags: [['Stand-up', 'スタンダップ'], ['Memes', 'ミーム'], ['Roasts', 'いじり'], ['Dark Humor', 'ブラックジョーク']],
    looking: ['Someone with thick skin', '打たれ強い人'],
    opener: ['ok your profile is cute but let’s see if you can handle my humor 😈', 'プロフかわいいね。でも俺のユーモアに耐えられるかな😈']
  },
  old_young: {
    name: ['Victor', 'ヴィクター'], age: 47, miles: 7,
    job: ['Regional Manager', '地域統括マネージャー'],
    bio: ['Young at heart. Established, mature, and ready to share my life with someone special. Age is just a number.',
          '心はいつも若い。安定してて大人で、特別な人と人生を分かち合う準備ができてる。年齢はただの数字。'],
    prompts: [
      [['Age range', '希望年齢'], ['22–26. I just connect better with younger energy.', '22〜26歳。若いエネルギーのほうが合うんだ。']],
      [['I feel most myself when', '一番自分らしい時'], ['Explaining things. I love to teach.', '何かを説明してる時。教えるのが好き。']],
      [['Fun fact', 'ちょっとした事実'], ['My ex-wife says I’m having a crisis. I call it a renaissance.', '元妻は危機だと言う。僕はルネサンスと呼んでる。']]
    ],
    tags: [['Wine', 'ワイン'], ['Convertibles', 'オープンカー'], ['Classic Rock', 'クラシックロック'], ['Mentoring', 'メンター']],
    looking: ['Long-term, eventually', 'いずれは長期的に'],
    opener: ['You seem very mature for your age, {N}.', '年の割にとても大人っぽいね、{N}。']
  },
  lucien_reservation_mirage: {
    name: ['Lucien', 'ルシアン'], age: 33, miles: 2,
    job: ['Hospitality Consultant', 'ホスピタリティ・コンサルタント'],
    bio: ['Food is my love language. I know every chef in this city and every table worth getting. Let me plan something unforgettable.',
          '食は私の愛の言語。この街のシェフも、取る価値のある席も全部知ってる。忘れられない夜を計画させて。'],
    prompts: [
      [['I’ll fall for you if', 'こうされたら惚れる'], ['You trust me to order for the table.', 'テーブルの注文を任せてくれたら。']],
      [['Together, we could', '一緒にできること'], ['Get into places nobody can get into. Probably.', '誰も入れない店に入れる。たぶん。']],
      [['Never have I ever', 'したことないこと'], ['Waited in line. I know a guy.', '行列に並ぶこと。知り合いがいるから。']]
    ],
    tags: [['Fine Dining', '美食'], ['Wine Lists', 'ワインリスト'], ['Rooftops', 'ルーフトップ'], ['Jazz', 'ジャズ']],
    looking: ['Romance', 'ロマンス'],
    opener: ['I know a place. Friday at 8? I’ll handle the reservation. ✨', 'いい店知ってる。金曜8時は？予約は任せて✨']
  },
  roman_industry_mystery: {
    name: ['Roman', 'ローマン'], age: 31, miles: 8,
    job: ['Entertainment (can’t say more)', 'エンタメ業界（これ以上は言えない）'],
    bio: ['I work in the industry. NDAs, you know how it is. I’ll tell you everything once I know I can trust you.',
          '業界で働いてる。守秘義務とかね、わかるでしょ。信頼できるってわかったら全部話すよ。'],
    prompts: [
      [['Two truths and a lie', '2つの真実と1つの嘘'], ['I’ve been on set with Drake. I own a yacht. I’m bad at keeping secrets.', 'ドレイクと現場にいた。ヨットを持ってる。秘密を守るのが苦手。']],
      [['I go crazy for', '夢中になるもの'], ['Mystery. Keep me guessing.', 'ミステリアスさ。予想させ続けて。']],
      [['Don’t hate me if I', '嫌いにならないで'], ['Disappear for a week. Work stuff.', '1週間消えても。仕事の関係で。']]
    ],
    tags: [['Nightlife', 'ナイトライフ'], ['Film', '映画'], ['VIP', 'VIP'], ['Mystery', 'ミステリー']],
    looking: ['Something exclusive', '特別な関係'],
    opener: ['can’t talk long, on set. but you caught my eye. more soon 😎', '撮影中だから長く話せない。でも目に留まった。また連絡する😎']
  },
  nico_boundary_pusher: {
    name: ['Nico', 'ニコ'], age: 29, miles: 3,
    job: ['Personal Trainer', 'パーソナルトレーナー'],
    bio: ['Playful, flirty, always up for fun. Life’s too short to take everything so seriously. I’ll push you to be your best self 💪',
          '遊び心があって、ちょっと軽くて、いつも楽しいこと大好き。人生は短いし、全部真剣に考えすぎないで。最高の自分になれるよう背中押すよ💪'],
    prompts: [
      [['I’m known for', 'よく言われること'], ['Not taking no for an answer. In the gym, I mean.', '「ノー」を答えとして受け取らないこと。ジムでの話ね。']],
      [['My simple pleasures', 'ささやかな楽しみ'], ['Teasing. If I tease you, I like you.', 'からかうこと。からかったら好きってこと。']],
      [['A shower thought I had', 'シャワー中に思ったこと'], ['Boundaries are just goals you haven’t crushed yet.', '境界線って、まだ越えてない目標なだけでしょ。']]
    ],
    tags: [['Fitness', 'フィットネス'], ['Beach Volleyball', 'ビーチバレー'], ['Parties', 'パーティー'], ['Spontaneous', '衝動的']],
    looking: ['Fun first', 'まずは楽しく'],
    opener: ['you look like you need to loosen up a little 😜 i can help with that', 'もうちょっと肩の力抜いたほうがいいね😜 手伝うよ']
  },
  blake_disruptor: {
    name: ['Blake', 'ブレイク'], age: 30, miles: 5,
    job: ['Founder & CEO, Stealth Startup', '創業者兼CEO（ステルス・スタートアップ）'],
    bio: ['Building the future. Pre-seed. Big vision. Looking for a co-founder in life who can handle my 5 AM routine and my 11 PM investor calls.',
          '未来を作ってる。プレシード。でかいビジョン。朝5時のルーティンと夜11時の投資家との電話に耐えられる人生の共同創業者を募集中。'],
    prompts: [
      [['The key to my heart', '私の心の鍵'], ['Disruption. Shake up my life like I’m shaking up the industry.', 'ディスラプション。業界を揺さぶるみたいに、俺の人生を揺さぶって。']],
      [['Typical Sunday', 'いつもの日曜'], ['Cold plunge, podcast, pitch deck, cold plunge.', '冷水浴、ポッドキャスト、ピッチ資料、冷水浴。']],
      [['Let’s debate', '議論しよう'], ['Is love scalable? (Yes. I have slides.)', '愛はスケールできるか？（できる。スライドある。）']]
    ],
    tags: [['Startups', 'スタートアップ'], ['Blockchain', 'ブロックチェーン'], ['Biohacking', 'バイオハック'], ['Podcasts', 'ポッドキャスト']],
    looking: ['A long-term merger', '長期的な合併'],
    opener: ['Quick intro: Blake, founder. Would love 15 mins of your time to share what I’m building 🚀', '簡単に自己紹介：ブレイク、創業者。俺が作ってるものを15分だけ紹介させて🚀']
  },
  julian_softboi_savior: {
    name: ['Julian', 'ジュリアン'], age: 28, miles: 2,
    job: ['Barista & Aspiring Life Coach', 'バリスタ＆ライフコーチ志望'],
    bio: ['In my healing era. Emotionally fluent, deeply self-aware, and here to hold space for you. Therapy is my cardio. (I have not been to therapy.)',
          'ヒーリング期。感情に敏感で、自己理解が深くて、君のための場所を作るためにここにいる。セラピーは僕の有酸素運動。（セラピーには行ってない。）'],
    prompts: [
      [['My love language', '愛の言語'], ['Helping you heal. You don’t have to do it alone.', '君の癒やしを手伝うこと。ひとりで頑張らなくていい。']],
      [['I’m looking for', '探している人'], ['Someone who’s been hurt. I understand people like that.', '傷ついたことのある人。そういう人のことがわかるんだ。']],
      [['Green flag', 'グリーンフラッグ'], ['I literally say “I hear you” all the time.', '「わかるよ」って本当にいつも言ってる。']]
    ],
    tags: [['Journaling', 'ジャーナリング'], ['Tarot', 'タロット'], ['Oat Milk', 'オーツミルク'], ['Vulnerability', '弱さを見せる']],
    looking: ['Healing together', '一緒に癒やされたい'],
    opener: ['hi {N}. i sense you’ve been through a lot. i’m a safe space 🌿', 'こんにちは{N}。いろいろあったんだね、伝わるよ。僕は安全な場所だよ🌿']
  },
  love_bomber: {
    name: ['Adrian', 'エイドリアン'], age: 32, miles: 4,
    job: ['Architect', '建築家'],
    bio: ['Hopeless romantic. When I know, I know. I believe in grand gestures, good-morning texts, and building a future together from day one.',
          '救いようのないロマンチスト。わかる時はわかる。大きな愛情表現と、おはようメッセージと、初日から二人の未来を作ることを信じてる。'],
    prompts: [
      [['I’ll fall for you if', 'こうされたら惚れる'], ['You let me spoil you. I mean REALLY spoil you.', '甘やかさせてくれたら。本当に、本気で甘やかすよ。']],
      [['My most irrational fear', '一番理不尽な怖いこと'], ['You not texting back within the hour.', '1時間以内に返信が来ないこと。']],
      [['We’re the same type of weird if', '同じタイプの変人なら'], ['You’ve also planned a wedding after one date.', 'あなたも1回目のデートで結婚式を計画したことがあるなら。']]
    ],
    tags: [['Romance', 'ロマンス'], ['Flowers', '花'], ['Weekend Trips', '週末旅行'], ['Forever', '永遠']],
    looking: ['Marriage', '結婚'],
    opener: ['{N}. I’ve never felt like this about a profile before. Can I call you? Now? 💐💐💐', '{N}。プロフィールでこんな気持ちになったの初めて。電話していい？今？💐💐💐']
  },
  normal_fake: {
    name: ['Evan', 'エヴァン'], age: 30, miles: 3,
    job: ['Accountant', '会計士'],
    bio: ['Pretty normal guy. Like hiking, cooking, and my dog Biscuit. Close with my family. Just looking for someone kind. (Honestly, that’s it.)',
          'わりと普通の男です。ハイキング、料理、犬のビスケットが好き。家族とは仲良し。優しい人を探してます。（本当にそれだけ。）'],
    prompts: [
      [['I’m looking for', '探している人'], ['Someone honest. I’m brutally honest myself.', '正直な人。自分もすごく正直なので。']],
      [['My friends would describe me as', '友達からの評価'], ['Easygoing. Well, my ex would say otherwise, but she was crazy.', 'おおらか。まあ元カノは違うって言うだろうけど、あいつはおかしかったから。']],
      [['Simple pleasures', 'ささやかな楽しみ'], ['Sunday dinner with my mom. Every week. Non-negotiable.', '毎週日曜は母とディナー。これは譲れない。']]
    ],
    tags: [['Hiking', 'ハイキング'], ['Dogs', '犬'], ['Cooking', '料理'], ['Family', '家族']],
    looking: ['Long-term', '長期的な関係'],
    opener: ['Hi {N}! Random, but I almost deleted this app tonight too. Then I saw you. Dinner? Drinks? Whatever you’re comfortable with 🙂 (I already found a few places.)', 'こんにちは{N}！急にごめん、実は今夜このアプリ消そうと思ってたんだ。そしたら君を見つけた。ディナー？飲み？君が楽なほうで🙂（もう何軒か探してある。）']
  },
  ivy_mercer: {
    name: ['Ivy', 'アイヴィー'], age: 27, miles: 6,
    job: ['Poet & Bookstore Clerk', '詩人＆書店員'],
    bio: ['Writing poems no one will read. Collecting moons. I’ll text you at 3 AM with a line that ruins your whole week (in a good way).',
          '誰にも読まれない詩を書いてる。月を集めてる。午前3時に、一週間を台無しにする一文を送るかも（いい意味で）。'],
    prompts: [
      [['Communication style', 'コミュニケーションスタイル'], ['Mysterious. Read into my silences.', 'ミステリアス。沈黙を読み取って。']],
      [['Me in one sentence', '私をひと言で'], ['Consistency is such a heavy word.', '一貫性って、重い言葉だよね。']],
      [['I won’t shut up about', '語り出したら止まらない'], ['The moon. Sylvia Plath. Myself, a little.', '月。シルヴィア・プラス。ちょっとだけ自分のこと。']]
    ],
    tags: [['Poetry', '詩'], ['Vinyl', 'レコード'], ['Moon Phases', '月の満ち欠け'], ['Thrifting', '古着']],
    looking: ['Let’s not label it', 'ラベルはつけないで'],
    opener: ['you look like a sentence i almost wrote', 'あなた、私が書きかけた一文みたい']
  },
  simone_brooks: {
    name: ['Simone', 'シモーヌ'], age: 31, miles: 4,
    job: ['Community Organizer', 'コミュニティ・オーガナイザー'],
    bio: ['Out, proud, and very involved in the community. I know everyone. Looking for someone who knows who they are and can prove it.',
          'カミングアウト済みで誇りを持ってて、コミュニティにすごく関わってる。みんな知り合い。自分が何者かわかってて、それを証明できる人を探してる。'],
    prompts: [
      [['Dealbreaker', '絶対ムリなこと'], ['“Just figuring it out.” Figure it out first.', '「まだ模索中」。模索してから来て。']],
      [['Together we could', '一緒にできること'], ['Go to every event. I run half of them.', '全部のイベントに行ける。半分は私が主催。']],
      [['Quick quiz', 'ちょっとクイズ'], ['Name three lesbian icons. You have ten seconds.', 'レズビアンのアイコンを3人挙げて。10秒で。']]
    ],
    tags: [['Pride', 'プライド'], ['Activism', 'アクティビズム'], ['Book Club', '読書会'], ['Brunch', 'ブランチ']],
    looking: ['Something serious', '真剣な関係'],
    opener: ['cute. so how long have you known? be honest', 'かわいい。で、いつから自覚あるの？正直に']
  },
  camila_reyes: {
    name: ['Camila', 'カミラ'], age: 26, miles: 5,
    job: ['Content Creator', 'コンテンツクリエイター'],
    bio: ['Private person on a public app 🤫 Soft life, golden hour, good vibes only. I keep my love life off the main feed.',
          '公開アプリにいるプライベート派🤫 ソフトライフ、ゴールデンアワー、いい雰囲気だけ。恋愛はメインの投稿には載せない。'],
    prompts: [
      [['Don’t hate me if I', '嫌いにならないで'], ['Post you as a hand in a coffee shop pic. No face, no case.', 'カフェの写真に手だけ載せても。顔なし、問題なし。']],
      [['My simple pleasures', 'ささやかな楽しみ'], ['Close Friends stories. You might make the list.', '親しい友達ストーリー。リスト入りできるかも。']],
      [['Relationship status', '関係の状態'], ['It’s complicated. (It doesn’t have to be.)', '複雑。（複雑じゃなくてもいいけど。）']]
    ],
    tags: [['Aesthetics', '映え'], ['Matcha', '抹茶'], ['Pilates', 'ピラティス'], ['Sunsets', '夕日']],
    looking: ['Something lowkey', 'ひっそりした関係'],
    opener: ['hiii 🤍 we should hang. just don’t tag me in anything lol', 'やっほー🤍 遊ぼ。でも何にもタグ付けしないでねw']
  }
};

// LoveLoop's in-app voice, used for nags and the swipe screen.
export const LL_NAGS = [
  ['💘 You have 3 new potential matches! Don’t keep them waiting.', '💘 新しいマッチ候補が3人！待たせないで。'],
  ['👀 Someone likes you. Want to see who?', '👀 あなたにいいねした人がいます。誰か見てみる？'],
  ['🤫 You have a secret admirer… Open LoveLoop to find out who.', '🤫 隠れファンがいます…LoveLoopを開いて確かめて。'],
  ['⏳ Don’t miss out on love! Your likes reset at midnight.', '⏳ 恋のチャンスを逃さないで！いいねは深夜0時にリセットされます。'],
  ['🔥 You’re on fire! 12 people viewed your profile today.', '🔥 大人気！今日12人があなたのプロフィールを見ました。'],
  ['💌 Your matches are waiting. Don’t leave them on read!', '💌 マッチ相手が待ってます。既読スルーしないで！'],
  ['✨ New people just joined in your area. Be the first to say hi.', '✨ 近くに新しい人が登録しました。最初に挨拶しよう。'],
  ['💔 Love doesn’t find you on the couch, {N}. Open LoveLoop.', '💔 恋はソファーでは見つからないよ、{N}。LoveLoopを開いて。']
];
export const LL_DATE_NAGS = [
  ['💌 {M} is free right now. Tap to meet up.', '💌 {M}が今なら会えるって。タップして会いに行こう。'],
  ['📅 You and {M} matched! Don’t let the spark fade.', '📅 {M}とマッチしました！火花を消さないで。'],
  ['👋 {M} sent you a message.', '👋 {M}からメッセージが届きました。']
];
// Once the daily date rule is off (LoveLoop is deleted / story done, or the GOLD cheat), nudges
// must not contradict that: dates are optional, so the app says so.
export const LL_OPTIONAL_DATE_NAGS = [
  ['💌 {M} is free right now if you feel like a date. Totally optional.', '💌 {M}が今なら会えるって。デートは自由、気が向いたらどうぞ。'],
  ['👋 {M} says hi. No pressure: dates are optional now.', '👋 {M}から「やあ」。プレッシャーなし、デートは自由参加。']
];
