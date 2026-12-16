// Crown & Coil: scenes, services and conversation pools for the hair salon in the mall.
// Written by Astra (ChatGPT) for Amber, Dec 15 2026 (SLTS_Crown_and_Coil_Cherise_and_Cameron_v2.zip, salon_scenes.json);
// art paths point at the test copy's art folder. Used by js/scenes/salon.js.
export const SALON = {
 "characterId": "cherise",
 "displayName": {
  "en": "Cherise",
  "ja": "シェリース"
 },
 "background": "test/assets/backgrounds/bg_crown_and_coil.webp",
 "spriteDirectory": "test/assets/sprites/scenes/npcs/cherise/",
 "scenes": {
  "first_visit": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_welcome.webp",
    "text": {
     "en": "There she is. Your chair missed you.",
     "ja": "あ、来た来た。いつもの席が待ってたよ。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "I missed your chair too. I brought pictures.",
     "ja": "私もこの席が恋しかった。写真持ってきたよ。"
    },
    "reactions": {
     "cherise": "test/assets/sprites/scenes/npcs/cherise/cherise_welcome.webp"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_playful.webp",
    "text": {
     "en": "Last time you said “pictures,” I had to scroll with both hands.",
     "ja": "この前も「写真持ってきた」って言って、両手でスクロールするはめになったよね。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "I narrowed it down this time.",
     "ja": "今回は絞ったよ。"
    },
    "reactions": {
     "cherise": "test/assets/sprites/scenes/npcs/cherise/cherise_playful.webp"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_consult.webp",
    "text": {
     "en": "Okay, show me. And tell me who keeps liking your stories but can’t text you back.",
     "ja": "よし、見せて。あと、ストーリーには毎回いいねするのに返信はしない人、あれ誰なの？"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "Can I get in the chair before we talk about him?",
     "ja": "その話、せめて座ってからでいい？"
    },
    "reactions": {
     "cherise": "test/assets/sprites/scenes/npcs/cherise/cherise_consult.webp"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_happy.webp",
    "text": {
     "en": "Of course. That’s why I saved it for you.",
     "ja": "もちろん。そのために席、取っといたんだから。"
    }
   }
  ],
  "return_visit": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_welcome.webp",
    "text": {
     "en": "Hey, Amy. Same as last time, or are we opening that photo album again?",
     "ja": "エイミー、いらっしゃい。前と同じにする？ それともまた写真アルバム見る？"
    }
   }
  ],
  "after_apply": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "text": {
     "en": "All right, turn your head. Look at it from the side. That’s my favorite part.",
     "ja": "はい、顔を少し横に向けて。横からも見てみて。そこが私のお気に入り。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_reveal.webp"
   }
  ],
  "care_complete": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_reveal.webp",
    "text": {
     "en": "There you go. Same look, just a little more love.",
     "ja": "はい、できあがり。髪型はそのまま、ちょっとたっぷりお手入れしといたよ。"
    }
   }
  ],
  "not_enough_funds": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_consult.webp",
    "text": {
     "en": "No pressure, babe. We can still talk through the look. That part’s free.",
     "ja": "無理しなくていいよ。どんな髪型がいいか、一緒に考えるだけなら無料だから。"
    }
   }
  ],
  "browsing": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_happy.webp",
    "text": {
     "en": "Take your time. I know you’re gonna ask what it looks like from the back anyway.",
     "ja": "ゆっくり見ていいよ。どうせ後ろからどう見えるかも聞くでしょ。"
    }
   }
  ],
  "first_try_on": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_happy.webp",
    "text": {
     "en": "See? This is why we don’t decide from the little picture.",
     "ja": "ね？ 小さい写真だけで決めちゃダメって、こういうこと。"
    }
   }
  ],
  "big_change": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_excited.webp",
    "text": {
     "en": "Oh, we’re doing a whole new look? Okay, let me turn this chair around.",
     "ja": "えっ、ガラッと変えるの？ よし、椅子を回すね。"
    }
   }
  ],
  "loves_your_look": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_love.webp",
    "text": {
     "en": "Oh, I love this on you. But you’re the one who has to love it tomorrow.",
     "ja": "あ、私これすごく好き。でも明日も好きって思えるかは、エイミー次第ね。"
    }
   }
  ],
  "politely_questions_your_style": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_question.webp",
    "text": {
     "en": "It’s cute. But be honest: are we doing all that before work? Want to try something easier first?",
     "ja": "かわいいよ。でも正直、仕事の前に毎朝これやれそう？ 先にもう少し楽な髪型を試す？"
    }
   }
  ],
  "tight_on_time": [
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "Okay, don’t laugh, but can we do the whole thing in twenty minutes?",
     "ja": "ねえ、笑わないで聞いて。全部、20分でできる？"
    },
    "reactions": {
     "cherise": "test/assets/sprites/scenes/npcs/cherise/cherise_consult.webp"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_awkward_smile.webp",
    "text": {
     "en": "Amy. You asked me that last time, too. I’m good, but I’m not magic.",
     "ja": "エイミー。この前もそう聞いたでしょ。腕には自信あるけど、魔法は使えないの。"
    }
   }
  ],
  "shop_talk": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_playful.webp",
    "text": {
     "en": "Jade came by earlier. Said she had no gossip, then stayed through somebody else’s whole appointment.",
     "ja": "さっきジェード来たよ。「噂話なんてない」って言いながら、次のお客さんが終わるまでずっといた。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "So what did she say?",
     "ja": "で、何て言ってたの？"
    },
    "reactions": {
     "cherise": "test/assets/sprites/scenes/npcs/cherise/cherise_playful.webp"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_happy.webp",
    "text": {
     "en": "See? This is why I leave an extra ten minutes for you.",
     "ja": "ほらね。だからエイミーの予約は10分長めに取ってるの。"
    }
   }
  ],
  "rinse_start": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_wash.webp",
    "text": {
     "en": "Your usual water temperature? I remember what you said the one time I went cold.",
     "ja": "お湯はいつもの温度でいい？ 一回冷たかったとき、何て言われたか覚えてるよ。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "reactions": {
     "cameron": "test/assets/sprites/scenes/npcs/cameron/cameron_wash.webp"
    },
    "text": {
     "en": "You should. I think the food court heard me.",
     "ja": "忘れないでね。フードコートまで聞こえたと思う。"
    }
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_amused.webp",
    "text": {
     "en": "They did. All right, lean back. I’ve got you.",
     "ja": "聞こえてたよ。はい、頭を後ろに。任せて。"
    }
   }
  ],
  "wash_to_shape": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_wash.webp",
    "text": {
     "en": "You’re all rinsed. Towel’s right here. Cherise, she’s ready for you.",
     "ja": "すすぎ終わったよ。タオルはここ。シェリース、そっちお願い。"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_welcome.webp",
    "text": {
     "en": "Come on over, Amy. I’m just shaping it today, just like we said.",
     "ja": "エイミー、こっちおいで。話したとおり、今日は形を整えるだけね。"
    }
   }
  ],
  "hydration_done": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_wash.webp",
    "text": {
     "en": "All done. I’ll leave it just how you came in, like you asked.",
     "ja": "終わったよ。頼まれたとおり、髪型は来たときのままね。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "reactions": {
     "cameron": "test/assets/sprites/scenes/npcs/cameron/cameron_wash.webp"
    },
    "text": {
     "en": "I’m trying to find a reason to stay in this chair.",
     "ja": "この椅子から立たなくていい理由、探してる。"
    }
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_amused.webp",
    "text": {
     "en": "Try the truth. It’s comfortable and you don’t feel like getting up.",
     "ja": "正直に言えば？ 座り心地がよくて、立ちたくないんでしょ。"
    }
   }
  ],
  "cherise_style_start": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_consult.webp",
    "text": {
     "en": "Come sit. Show me the picture you actually like, not the one everybody voted for.",
     "ja": "座って。みんなが選んだ写真じゃなくて、エイミーが本当に好きなやつ見せて。"
    }
   }
  ],
  "cam_always_peaceful": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_welcome.webp",
    "text": {
     "en": "You can sit here without a hair emergency, you know.",
     "ja": "髪に何もなくても、ここに座っていいんだよ。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "reactions": {
     "cameron": "test/assets/sprites/scenes/npcs/cameron/cameron_welcome.webp"
    },
    "text": {
     "en": "Good, because today I just wanted ten minutes without my phone.",
     "ja": "よかった。今日はスマホを見ない時間が10分ほしかっただけなの。"
    }
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_deadpan.webp",
    "text": {
     "en": "We can do ten. Leave it facedown, though. You’re already looking at it.",
     "ja": "10分ならいいよ。でも画面は伏せて。もう見てるじゃん。"
    }
   }
  ],
  "cam_text_back": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_curious.webp",
    "text": {
     "en": "You know I mind my business. But did he ever text you back?",
     "ja": "口出しする気はないけどさ。あの人、結局返信してきた？"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "reactions": {
     "cameron": "test/assets/sprites/scenes/npcs/cameron/cameron_curious.webp"
    },
    "text": {
     "en": "You waited exactly four seconds to ask that.",
     "ja": "聞くまでにきっかり4秒しか我慢しなかったね。"
    }
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_amused.webp",
    "text": {
     "en": "That’s growth. You used to get asked at the door.",
     "ja": "成長したでしょ。前はドア入った瞬間に聞いてたから。"
    }
   }
  ],
  "cherise_day_off": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_welcome.webp",
    "text": {
     "en": "You got the whole afternoon off, and you came here?",
     "ja": "午後まるごと休みなのに、ここ来たの？"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "reactions": {
     "cherise": "test/assets/sprites/scenes/npcs/cherise/cherise_welcome.webp"
    },
    "text": {
     "en": "Where else can I get my hair done and hear what the mall’s been up to?",
     "ja": "髪やってもらいながら、モールの近況まで聞けるとこ、ほかにある？"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_playful.webp",
    "text": {
     "en": "Fair. Sit down. We have to start with the food court.",
     "ja": "たしかに。座って。まずフードコートの話からね。"
    }
   }
  ],
  "duo_outside_voice": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_playful.webp",
    "text": {
     "en": "Cam, you said you weren’t listening.",
     "ja": "キャム、聞いてないって言ったよね。"
    }
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_deadpan.webp",
    "text": {
     "en": "I wasn’t. Then she said he brought his own ring light.",
     "ja": "聞いてなかったよ。自分のリングライト持ってきたって聞くまでは。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "reactions": {
     "cameron": "test/assets/sprites/scenes/npcs/cameron/cameron_deadpan.webp"
    },
    "text": {
     "en": "For one picture!",
     "ja": "写真、一枚のためにね！"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_happy.webp",
    "text": {
     "en": "See, now I want to know if the picture was even good.",
     "ja": "ほら、今度は写真がちゃんと撮れてたのか気になるじゃん。"
    }
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_curious.webp",
    "text": {
     "en": "Was it?",
     "ja": "で、どうだった？"
    }
   }
  ],
  "duo_usual_chair": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_welcome.webp",
    "text": {
     "en": "Amy, she saved your chair. I saved you the last good towel.",
     "ja": "エイミー、シェリースが席取っといたよ。俺は最後のふかふかのタオル。"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_playful.webp",
    "text": {
     "en": "He means the pink one he hides from the rest of us.",
     "ja": "みんなに使われないように隠してる、あのピンクのやつね。"
    }
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_amused.webp",
    "text": {
     "en": "And now you see what happens when I share.",
     "ja": "こうなるから人に分けたくないんだよな。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "reactions": {
     "cameron": "test/assets/sprites/scenes/npcs/cameron/cameron_amused.webp"
    },
    "text": {
     "en": "I feel extremely special.",
     "ja": "すごく特別扱いされてる気がする。"
    }
   }
  ],
  "tea_karaoke_deposit": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "text": {
     "en": "Someone asked if karaoke takes a security deposit for “emotional damage.”",
     "ja": "カラオケで「精神的ダメージ」に備えて保証金が要るか聞いた人がいたって。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_phone.webp"
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "text": {
     "en": "If you’re planning to sing three breakup songs in a row, maybe it should.",
     "ja": "失恋ソングを3曲連続で入れるなら、取ったほうがいいかもね。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_tea.webp"
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "reactions": {
     "cameron": "test/assets/sprites/scenes/npcs/cameron/cameron_tea.webp"
    },
    "text": {
     "en": "Wait. Who was getting the deposit back?",
     "ja": "待って。誰に保証金が返ってくるの？"
    }
   }
  ],
  "tea_food_court_voice_note": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "text": {
     "en": "A guy sent a six-minute voice note to ask where the food court was.",
     "ja": "フードコートの場所を聞くのに、6分のボイスメッセージ送った人がいたって。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_phone.webp"
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "reactions": {
     "cameron": "test/assets/sprites/scenes/npcs/cameron/cameron_phone.webp"
    },
    "text": {
     "en": "The signs have arrows.",
     "ja": "案内板に矢印ついてるよね。"
    }
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "text": {
     "en": "Yeah. Hang on, he sent a part two.",
     "ja": "うん。待って、続編まで来た。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_deadpan.webp"
   }
  ],
  "tea_plus_one": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "text": {
     "en": "Someone brought a plus-one to a first date. Not a dog. His cousin.",
     "ja": "初デートに同伴者を連れてきた人がいたって。犬じゃなくて、いとこ。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_tea.webp"
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "reactions": {
     "cherise": "test/assets/sprites/scenes/npcs/cherise/cherise_tea.webp"
    },
    "text": {
     "en": "Did the cousin know it was a date?",
     "ja": "いとこはデートだって知ってたの？"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "text": {
     "en": "Apparently the cousin was the only one having a good time.",
     "ja": "楽しんでたの、いとこだけだったらしいよ。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_shock.webp"
   }
  ],
  "tea_mall_group_photo": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "text": {
     "en": "There are fourteen pictures in the mall group chat. Each one is of the same pigeon.",
     "ja": "モールのグループチャットに写真が14枚。全部、同じハト。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_phone.webp"
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "text": {
     "en": "Fifteen. I got his good side.",
     "ja": "15枚。私がいい角度から撮った。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_delighted.webp"
   }
  ],
  "tea_jay_two_am": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "text": {
     "en": "I heard Jay hit you with “you up?” and didn’t even have a plan. Am I missing a second text?",
     "ja": "ジェイ、「起きてる？」って送ってきたのに何の予定もなかったって聞いたよ。続きのメッセージは？"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_tea.webp"
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "reactions": {
     "cherise": "test/assets/sprites/scenes/npcs/cherise/cherise_tea.webp"
    },
    "text": {
     "en": "No. That was the plan.",
     "ja": "ないよ。それが予定だった。"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "text": {
     "en": "Oh. So he was booking an appointment he didn’t intend to show up for.",
     "ja": "ああ。来る気のない予約を入れようとしたわけね。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_shock.webp"
   }
  ],
  "tea_house_date": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "text": {
     "en": "I heard his idea of a date was “come over.” And his backup plan was also “come over.”",
     "ja": "デートの案が「うち来なよ」で、代案も「うち来なよ」だったって聞いたよ。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_tea.webp"
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "reactions": {
     "cameron": "test/assets/sprites/scenes/npcs/cameron/cameron_tea.webp"
    },
    "text": {
     "en": "I’m sure the couch was thrilled.",
     "ja": "ソファは大喜びだったと思う。"
    }
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "text": {
     "en": "At least the salon puts snacks out.",
     "ja": "うちのサロンだってお菓子くらい出すよ。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_amused.webp"
   }
  ],
  "tea_lucien_reservation": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "text": {
     "en": "Lucien and the reservations. Did he ever tell you what name the table was under?",
     "ja": "ルシアンの予約の話だけど、何の名前で取ったかは言った？"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_phone.webp"
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "reactions": {
     "cherise": "test/assets/sprites/scenes/npcs/cherise/cherise_phone.webp"
    },
    "text": {
     "en": "The man could talk. I’ll give him that.",
     "ja": "口は達者だったよ。それは認める。"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "text": {
     "en": "So can I. And your appointment was real.",
     "ja": "私だってね。それに、エイミーの予約は本物。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_playful.webp"
   }
  ],
  "tea_adrian_too_much": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "text": {
     "en": "I hear Adrian comes in talking like it’s your five-year anniversary before you’ve ordered drinks.",
     "ja": "エイドリアン、飲み物を頼む前から付き合って5年みたいな話するらしいね。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_tea.webp"
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "reactions": {
     "cameron": "test/assets/sprites/scenes/npcs/cameron/cameron_tea.webp"
    },
    "text": {
     "en": "I was still trying to find the drinks menu.",
     "ja": "こっちはまだドリンクメニュー探してたのに。"
    }
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "text": {
     "en": "Then you were right to slow it down.",
     "ja": "じゃあ、ゆっくりでいいって思ったのは正解だよ。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_delighted.webp"
   }
  ],
  "tea_xavier_library": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "text": {
     "en": "Xavier remembers what books people pick out. That’s sweet. Not everybody pays attention like that.",
     "ja": "ザビエルって、人が選んだ本を覚えてるんだね。そうやって気にかけてくれる人、なかなかいないよ。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_delighted.webp"
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "reactions": {
     "cherise": "test/assets/sprites/scenes/npcs/cherise/cherise_delighted.webp"
    },
    "text": {
     "en": "I like that. It’s nice when somebody actually pays attention.",
     "ja": "いいね。ちゃんと気にかけてくれる人って嬉しい。"
    }
   }
  ],
  "tea_james_fries": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "text": {
     "en": "I like that James remembers what people order. Nobody needs a speech when what they want is fries.",
     "ja": "ジェームズがお客さんの注文覚えてるの、いいね。ポテトが食べたいときに長い話はいらないよ。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_delighted.webp"
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "reactions": {
     "cameron": "test/assets/sprites/scenes/npcs/cameron/cameron_delighted.webp"
    },
    "text": {
     "en": "You understand me.",
     "ja": "分かってるね。"
    }
   }
  ],
  "tea_christy_tea": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "text": {
     "en": "I heard Christy tried a customer’s tea recommendation and came back to thank them. Being listened to feels good, right?",
     "ja": "クリスティ、お客さんが勧めたお茶を試して、わざわざお礼を言いに来たんだって。ちゃんと聞いてもらえると嬉しいよね。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_delighted.webp"
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "reactions": {
     "cherise": "test/assets/sprites/scenes/npcs/cherise/cherise_delighted.webp"
    },
    "text": {
     "en": "Yeah. Nice to have a good story for once.",
     "ja": "うん。たまにはいい話があってよかった。"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "text": {
     "en": "Those are allowed in here, too.",
     "ja": "ここ、いい話も持ち込み可だからね。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_happy.webp"
   }
  ],
  "tea_andrew_park": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "text": {
     "en": "Somebody was talking about a guy at the park who’s easy to be quiet around. I like that. Some people try to fill every gap.",
     "ja": "公園に、隣で黙ってても気まずくならない人がいるって聞いたよ。いいね。沈黙を全部埋めようとする人もいるのに。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_delighted.webp"
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "reactions": {
     "cameron": "test/assets/sprites/scenes/npcs/cameron/cameron_delighted.webp"
    },
    "text": {
     "en": "I could use some of that, honestly.",
     "ja": "正直、私もそういう時間ほしいな。"
    }
   }
  ],
  "tea_reservation_before": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "text": {
     "en": "I keep hearing about a man who treats “I know the owner” as a reservation confirmation.",
     "ja": "「オーナーと知り合い」を予約の確認だと思ってる人の話、よく聞くんだよね。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_tea.webp"
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "text": {
     "en": "I know you. I still have to put my appointments in the book.",
     "ja": "俺だってシェリースと知り合いだけど、予約はちゃんと帳簿に入れるよ。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_deadpan.webp"
   }
  ],
  "tea_late_text_before": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "text": {
     "en": "I hear somebody’s “you up?” text goes out like a public weather alert.",
     "ja": "誰かの「起きてる？」が気象警報みたいに一斉配信されるって聞いたよ。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_phone.webp"
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "reactions": {
     "cameron": "test/assets/sprites/scenes/npcs/cameron/cameron_phone.webp"
    },
    "text": {
     "en": "Then I’d like to turn off notifications for my area.",
     "ja": "じゃあ、うちの地域の通知はオフにしたい。"
    }
   }
  ],
  "tea_couch_before": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "text": {
     "en": "Somebody on LoveLoop put “homebody” in his bio. Turns out he meant everybody should come to his house.",
     "ja": "LoveLoopで「インドア派」って書いてた人、みんなに自分の家まで来てほしいって意味だったらしいよ。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_tea.webp"
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "text": {
     "en": "I thought the home was supposed to go both ways.",
     "ja": "インドア派って、お互いの家の話じゃないの？"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_amused.webp"
   }
  ],
  "tea_big_speech_before": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "text": {
     "en": "Some guy on LoveLoop has a five-year plan for couples and a five-minute attention span.",
     "ja": "LoveLoopに、カップルの5年計画はあるのに集中力は5分しか続かない人がいるって。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_tea.webp"
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "text": {
     "en": "Five minutes? So everybody needs to get their questions in early.",
     "ja": "5分？ じゃあ質問ある人は先に聞いとかないとね。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_shock.webp"
   }
  ],
  "tea_jade_receipts": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "text": {
     "en": "Jade came in with a smoothie and a folder called “for context.” I did not touch the phone.",
     "ja": "ジェードがスムージーと「参考資料」って名前のフォルダを持ってきた。私はスマホに触らなかったよ。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_phone.webp"
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "reactions": {
     "cherise": "test/assets/sprites/scenes/npcs/cherise/cherise_phone.webp"
    },
    "text": {
     "en": "You looked at it, though.",
     "ja": "でも見たでしょ。"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "text": {
     "en": "We all looked.",
     "ja": "全員見た。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_playful.webp"
   }
  ],
  "tea_chloe_cookies": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "text": {
     "en": "Chloe dropped off cookies and said they weren’t for anybody in particular. Your name was on the box.",
     "ja": "クロエがクッキー置いてって、「誰宛てでもない」って。箱にエイミーの名前書いてあったけど。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_delighted.webp"
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "reactions": {
     "cameron": "test/assets/sprites/scenes/npcs/cameron/cameron_delighted.webp"
    },
    "text": {
     "en": "That sounds exactly like Chloe.",
     "ja": "すごくクロエらしいね。"
    }
   }
  ],
  "tea_min_low_key": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "text": {
     "en": "Min said “I don’t gossip,” then asked if the story had a part two.",
     "ja": "ミン、「噂話はしない」って言った直後に「続きあるの？」って聞いてた。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_tea.webp"
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "text": {
     "en": "That’s not gossip. That’s being a returning customer.",
     "ja": "噂話じゃないよ。常連ってこと。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_deadpan.webp"
   }
  ],
  "tea_app_engagement": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "text": {
     "en": "LoveLoop asks if you’re “enjoying the app” right after you block somebody. That’s one definition of engagement.",
     "ja": "LoveLoopって、誰かをブロックした直後に「アプリを楽しんでますか？」って聞いてくる。関心があるといえば、そうか。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_phone.webp"
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "text": {
     "en": "The only engagement I’m seeing is between Amy and the Block button.",
     "ja": "エイミーと一番うまくいってるの、ブロックボタンじゃない？"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_tea.webp"
   }
  ],
  "tea_app_filter": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "text": {
     "en": "LoveLoop lets you filter by height, but not “has made a reservation before.” I have notes.",
     "ja": "LoveLoop、身長では絞れるのに「予約したことがある」では絞れない。言いたいことあるわ。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_shock.webp"
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "reactions": {
     "cherise": "test/assets/sprites/scenes/npcs/cherise/cherise_shock.webp"
    },
    "text": {
     "en": "I’d pay for “knows what day it is.”",
     "ja": "「今日が何曜日か知ってる」なら課金する。"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "text": {
     "en": "Don’t say that out loud. They’ll make it premium.",
     "ja": "声に出さないで。プレミアム機能にされるよ。"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_happy.webp"
   }
  ],
  "jade_the_chair_angle": [
   {
    "character": "jade",
    "text": {
     "en": "Hey, Amy. Is Cameron working Saturday? I’m asking because I’m very organized.",
     "ja": "ねえエイミー、土曜ってキャメロンいる？ 予定をきっちり立てたいだけだから。"
    },
    "speaker": {
     "en": "Jade",
     "ja": "ジェード"
    },
    "mood": "amused"
   },
   {
    "character": "amy",
    "text": {
     "en": "You asked me the same thing last Saturday.",
     "ja": "先週の土曜も同じこと聞いたよね。"
    },
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    }
   },
   {
    "character": "jade",
    "text": {
     "en": "See? Consistency. Write that down.",
     "ja": "ほら、一貫してるでしょ。メモしといて。"
    },
    "speaker": {
     "en": "Jade",
     "ja": "ジェード"
    },
    "mood": "determined"
   }
  ],
  "jade_mirror_check": [
   {
    "character": "jade",
    "text": {
     "en": "Be honest. Does this look good from the back, or did I only check the front because Cameron was standing there?",
     "ja": "正直に言って。後ろから見てもいい感じ？ それともキャメロンが前にいたから正面しか見てなかっただけ？"
    },
    "speaker": {
     "en": "Jade",
     "ja": "ジェード"
    },
    "mood": "skeptical"
   },
   {
    "character": "amy",
    "text": {
     "en": "Both things can be true. It looks great.",
     "ja": "どっちも本当かも。似合ってるよ。"
    },
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    }
   },
   {
    "character": "jade",
    "text": {
     "en": "Thank you. For the compliment and for not making me repeat the question.",
     "ja": "ありがと。褒めてくれたことと、その質問をもう一回言わせなかったことにね。"
    },
    "speaker": {
     "en": "Jade",
     "ja": "ジェード"
    },
    "mood": "amused"
   }
  ],
  "malik_haircut_glow": [
   {
    "character": "malik",
    "text": {
     "en": "You caught me right after a haircut, which is when I am least humble.",
     "ja": "切ったばかりのとこ見られたか。一番調子に乗ってるタイミングだよ。"
    },
    "speaker": {
     "en": "Malik",
     "ja": "マリク"
    },
    "mood": "amused"
   },
   {
    "character": "amy",
    "text": {
     "en": "So I should pretend I didn’t see you checking your reflection in the front door?",
     "ja": "じゃあ、入り口のガラスで髪チェックしてたのは見なかったことにする？"
    },
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    }
   },
   {
    "character": "malik",
    "text": {
     "en": "Please. That was between me and the glass.",
     "ja": "頼む。あれは俺とガラスだけの話だから。"
    },
    "speaker": {
     "en": "Malik",
     "ja": "マリク"
    },
    "mood": "amused"
   }
  ],
  "malik_spare_time": [
   {
    "character": "malik",
    "text": {
     "en": "My haircut was supposed to take twenty minutes. Then I sat under the warm towel and stopped caring about time.",
     "ja": "カット、20分で済むはずだったんだけど。温かいタオルかけてもらったら時間とかどうでもよくなった。"
    },
    "speaker": {
     "en": "Malik",
     "ja": "マリク"
    },
    "mood": "amused"
   },
   {
    "character": "amy",
    "text": {
     "en": "Welcome to my entire reason for coming here.",
     "ja": "私がここに来る理由、そのものだよ。"
    },
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    }
   }
  ],
  "jade_malik_same_time": [
   {
    "character": "jade",
    "text": {
     "en": "Malik said he was “just stopping in.” He already put his phone on the charger.",
     "ja": "マリク、「ちょっと寄っただけ」って言って、もうスマホ充電してるよ。"
    },
    "speaker": {
     "en": "Jade",
     "ja": "ジェード"
    },
    "mood": "skeptical"
   },
   {
    "character": "malik",
    "text": {
     "en": "And you said you were checking appointment times. We’re both great at casual visits.",
     "ja": "ジェードは予約の時間聞くだけって言ってたね。俺たち二人とも、ちょっと寄るのが得意だな。"
    },
    "speaker": {
     "en": "Malik",
     "ja": "マリク"
    },
    "mood": "amused"
   },
   {
    "character": "amy",
    "text": {
     "en": "I like how nobody’s getting ready to leave.",
     "ja": "帰る準備してる人、誰もいないのがいいね。"
    },
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    }
   }
  ],
  "cherise_jade_next_week": [
   {
    "character": "cherise",
    "text": {
     "en": "Jade, you want the same time next week?",
     "ja": "ジェード、来週も同じ時間でいい？"
    },
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_consult.webp"
   },
   {
    "character": "jade",
    "text": {
     "en": "Who’s closing? Just so I know how much time I have.",
     "ja": "誰が閉店までいる？ 時間に余裕あるか気になっただけ。"
    },
    "speaker": {
     "en": "Jade",
     "ja": "ジェード"
    },
    "mood": "amused"
   },
   {
    "character": "cherise",
    "text": {
     "en": "Cameron. I know which question you meant.",
     "ja": "キャメロン。聞きたかったの、そこね。"
    },
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_playful.webp"
   },
   {
    "character": "jade",
    "text": {
     "en": "Amy, don’t look at me.",
     "ja": "エイミー、こっち見ないで。"
    },
    "speaker": {
     "en": "Jade",
     "ja": "ジェード"
    },
    "mood": "skeptical"
   }
  ],
  "cameron_jade_towels": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_wash.webp",
    "text": {
     "en": "Here you go, Jade. I put yours in the warmer when I saw you coming.",
     "ja": "はい、ジェード。来るのが見えたから、タオル温めといたよ。"
    }
   },
   {
    "character": "jade",
    "speaker": {
     "en": "Jade",
     "ja": "ジェード"
    },
    "text": {
     "en": "You did? Thanks, Cam.",
     "ja": "温めてくれたの？ ありがと、キャム。"
    },
    "mood": "amused"
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "Oh, you warm hers up before she gets here?",
     "ja": "へえ、ジェードのは来る前から温めておくんだ？"
    }
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_deadpan.webp",
    "text": {
     "en": "I can warm yours up too, Amy.",
     "ja": "エイミーのだって温められるよ。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "That wasn’t the question.",
     "ja": "聞いたのはそこじゃないけど。"
    }
   },
   {
    "character": "jade",
    "speaker": {
     "en": "Jade",
     "ja": "ジェード"
    },
    "text": {
     "en": "Amy. Let me enjoy my towel.",
     "ja": "エイミー。私にこのタオルを楽しませて。"
    },
    "mood": "amused"
   }
  ],
  "cherise_malik_no_inch": [
   {
    "character": "cherise",
    "text": {
     "en": "He said “just the ends” about his haircut, then checked every inch in that mirror.",
     "ja": "「先っぽだけで」って言ったのに、鏡で全部チェックしてたよ。"
    },
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_playful.webp"
   },
   {
    "character": "malik",
    "text": {
     "en": "I take quality control seriously.",
     "ja": "仕上がりの確認は真剣にやるから。"
    },
    "speaker": {
     "en": "Malik",
     "ja": "マリク"
    },
    "mood": "amused"
   },
   {
    "character": "cherise",
    "text": {
     "en": "Lucky for you, so do I.",
     "ja": "よかったね。私もだよ。"
    },
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_happy.webp"
   }
  ],
  "cameron_malik_the_line": [
   {
    "character": "malik",
    "text": {
     "en": "Cam, who was the guy taking selfies in the salon window?",
     "ja": "キャム、店の窓で自撮りしてた人、誰？"
    },
    "speaker": {
     "en": "Malik",
     "ja": "マリク"
    },
    "mood": "amused"
   },
   {
    "character": "cameron",
    "text": {
     "en": "Malik, that was your reflection.",
     "ja": "マリク、あれは窓に映ったお前だよ。"
    },
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_deadpan.webp"
   },
   {
    "character": "malik",
    "text": {
     "en": "That explains why his haircut was fire.",
     "ja": "どうりで髪型バッチリだったわけだ。"
    },
    "speaker": {
     "en": "Malik",
     "ja": "マリク"
    },
    "mood": "amused"
   }
  ],
  "cherise_jade_warmer": [
   {
    "character": "jade",
    "speaker": {
     "en": "Jade",
     "ja": "ジェード"
    },
    "text": {
     "en": "Is it just me, or is Cameron really good at remembering little things?",
     "ja": "私だけかな。キャメロンって、細かいことよく覚えてない？"
    },
    "mood": "amused"
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_playful.webp",
    "text": {
     "en": "Depends who’s asking. He forgot his own lunch today.",
     "ja": "相手によるね。今日、自分のお昼ごはん忘れてきたよ。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "Interesting. He didn’t forget your towel.",
     "ja": "へえ。ジェードのタオルは忘れてなかったね。"
    }
   },
   {
    "character": "jade",
    "speaker": {
     "en": "Jade",
     "ja": "ジェード"
    },
    "text": {
     "en": "I don’t like having both of you here when I ask questions.",
     "ja": "二人そろってるときに聞くんじゃなかった。"
    },
    "mood": "amused"
   }
  ],
  "duo_towel_anticipation": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_playful.webp",
    "text": {
     "en": "Jade isn’t here yet. You can turn the towel warmer off until she gets here.",
     "ja": "ジェード、まだ来てないよ。来るまでタオルウォーマー消してていいから。"
    }
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_deadpan.webp",
    "text": {
     "en": "It’s for whichever customer comes in next.",
     "ja": "次に来るお客さんのためだよ。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "Sure. The one whose name you wrote on it.",
     "ja": "うん。名前まで書いといたお客さんね。"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_happy.webp",
    "text": {
     "en": "Mind your business, Amy. He only wrote a J.",
     "ja": "詮索しないの、エイミー。書いてたのは「J」だけよ。"
    }
   }
  ],
  "tea_profile_crop": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_phone.webp",
    "text": {
     "en": "Why is every group photo on LoveLoop a game of Guess Which One?",
     "ja": "LoveLoopの集合写真、なんで毎回「本人はどれ？」クイズなの？"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "I always pick the dog.",
     "ja": "私はいつも犬を選ぶ。"
    }
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_amused.webp",
    "text": {
     "en": "Good. The dog was the only one looking at the camera.",
     "ja": "正解。カメラ見てたの、犬だけだったし。"
    }
   }
  ],
  "tea_algorithm_feedback": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_tea.webp",
    "text": {
     "en": "The app asked why I hid somebody. None of the options were “I have eyes.”",
     "ja": "アプリに非表示の理由を聞かれたけど、「見れば分かる」って選択肢はなかった。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "They’d have to let you attach screenshots.",
     "ja": "スクショ添付させてくれないとね。"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_playful.webp",
    "text": {
     "en": "Then they’d be the ones hitting Skip.",
     "ja": "そしたら、向こうがスキップ押すよ。"
    }
   }
  ],
  "tea_voice_prompt": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_tea.webp",
    "text": {
     "en": "Why does a ten-second profile prompt always contain three podcast plugs?",
     "ja": "10秒のプロフィール音声に、なんでポッドキャストの宣伝が3つも入るの？"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "Maybe the fourth one is behind a paywall.",
     "ja": "4つ目は有料なのかも。"
    }
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_amused.webp",
    "text": {
     "en": "Then I’m finally at peace with the free version.",
     "ja": "なら無料版で全然いいや。"
    }
   }
  ],
  "tea_fish_photo": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_phone.webp",
    "text": {
     "en": "Three profiles in a row had the same fish. I think the fish is the one dating.",
     "ja": "3人連続で同じ魚の写真だった。あれ、魚のほうが相手探してるんじゃない？"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "At least it leaves the house.",
     "ja": "少なくとも外には出てるね。"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_playful.webp",
    "text": {
     "en": "And it has one good picture. Already ahead of some people.",
     "ja": "まともな写真も一枚ある。そこは一部の人より上。"
    }
   }
  ],
  "tea_nearby_radius": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_tea.webp",
    "text": {
     "en": "The app called somebody forty miles away “just around the corner.”",
     "ja": "40マイル先の人を、アプリが「すぐ近く」って。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "Maybe the corner is very wide.",
     "ja": "すごく大きな角なんだよ。"
    }
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_amused.webp",
    "text": {
     "en": "Then the corner can pay for gas.",
     "ja": "じゃあその角にガソリン代出してもらおう。"
    }
   }
  ],
  "tea_two_truths": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_tea.webp",
    "text": {
     "en": "His Two Truths and a Lie were all about owning a boat.",
     "ja": "「2つの真実と1つの嘘」が全部、船を持ってる話だったんだって。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "Does he own a boat?",
     "ja": "で、船は持ってるの？"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_playful.webp",
    "text": {
     "en": "That was apparently the lie.",
     "ja": "そこが嘘だったらしい。"
    }
   }
  ],
  "tea_same_prompt": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_phone.webp",
    "text": {
     "en": "Everybody says their simple pleasure is “coffee and deep conversations.”",
     "ja": "みんな、小さな幸せは「コーヒーと深い会話」って書いてる。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "Then why do they keep opening with “hey”?",
     "ja": "じゃあなんで最初のメッセージが「やあ」なの？"
    }
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_amused.webp",
    "text": {
     "en": "Maybe the coffee hasn’t hit yet.",
     "ja": "まだコーヒーが効いてないんじゃない。"
    }
   }
  ],
  "tea_push_notification": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_tea.webp",
    "text": {
     "en": "LoveLoop said “someone’s waiting for you.” It was a discount on Premium.",
     "ja": "LoveLoopから「あなたを待ってる人がいます」って来た。プレミアムの割引だった。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "Did the discount send a follow-up?",
     "ja": "その割引、追いメッセージしてきた？"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_playful.webp",
    "text": {
     "en": "Two. Very serious about me, apparently.",
     "ja": "2回ね。私のこと、かなり本気らしい。"
    }
   }
  ],
  "tea_outfit_committee": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_tea.webp",
    "text": {
     "en": "Jade asked for an outfit vote, then sent six pictures of the exact same jacket.",
     "ja": "ジェードがコーデ投票って言って、まったく同じジャケットの写真を6枚送ってきた。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "Different lighting?",
     "ja": "照明が違ったとか？"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_happy.webp",
    "text": {
     "en": "One was from the back. She said that was a whole different item.",
     "ja": "一枚は後ろから。本人いわく、あれは別の服。"
    }
   }
  ],
  "tea_emergency_cookie": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_phone.webp",
    "text": {
     "en": "Chloe labeled a cookie “for emergencies” and put it at the front of the fridge.",
     "ja": "クロエがクッキーに「緊急用」って書いて、冷蔵庫の一番手前に置いた。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "What counts as an emergency?",
     "ja": "何が緊急にあたるの？"
    }
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_deadpan.webp",
    "text": {
     "en": "She said “you’ll know.” I knew within nine minutes.",
     "ja": "「そのとき分かる」って。9分で分かった。"
    }
   }
  ],
  "tea_min_group_chat": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_tea.webp",
    "text": {
     "en": "Min didn’t say a word in the group chat, then reacted to every message at one in the morning.",
     "ja": "ミン、グループチャットで一言もしゃべらなかったのに、午前1時に全部にリアクションしてた。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "That’s reading the whole case file.",
     "ja": "事件の資料、全部読んでるね。"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_happy.webp",
    "text": {
     "en": "And leaving no written statement. Smart.",
     "ja": "しかも供述は残さない。賢い。"
    }
   }
  ],
  "tea_mia_pickup": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_tea.webp",
    "text": {
     "en": "Mia said she was two minutes away. I think she was two minutes from deciding what to wear.",
     "ja": "ミアが「あと2分」って。何着るか決めるまでの2分だったと思う。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "Did the outfit justify it?",
     "ja": "待ったかいはある服だった？"
    }
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_deadpan.webp",
    "text": {
     "en": "I hate that the answer is yes.",
     "ja": "悔しいけど、あった。"
    }
   }
  ],
  "tea_malik_mirror": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_phone.webp",
    "text": {
     "en": "Malik walked past the mirror twice and called it checking the weather.",
     "ja": "マリク、鏡の前を2回通って「天気見てただけ」って。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "What was the forecast?",
     "ja": "予報は？"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_happy.webp",
    "text": {
     "en": "Clear with a very strong chance of a fresh lineup.",
     "ja": "快晴、きれいな生え際の確率かなり高め。"
    }
   }
  ],
  "tea_jade_exit": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_tea.webp",
    "text": {
     "en": "Jade said she needed to leave before she started another story.",
     "ja": "ジェードが「次の話を始める前に帰らなきゃ」って。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "She started it in the doorway, didn’t she?",
     "ja": "ドアのところで始めたでしょ。"
    }
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_deadpan.webp",
    "text": {
     "en": "Shoes pointed out. Entire conversation pointed in.",
     "ja": "靴は外向いてたけど、話は全部こっち向き。"
    }
   }
  ],
  "tea_chloe_purse": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_tea.webp",
    "text": {
     "en": "Chloe told me she only brought essentials. Her bag contained a full fork-and-knife set.",
     "ja": "クロエが「必要なものしか持ってない」って。バッグにフォークとナイフ一式入ってた。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "What if we get cake?",
     "ja": "ケーキ出てきたらどうするの？"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_happy.webp",
    "text": {
     "en": "That’s exactly what she said.",
     "ja": "本人もまったく同じこと言ってた。"
    }
   }
  ],
  "tea_friends_group_photo": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_phone.webp",
    "text": {
     "en": "Somebody asked for one group photo. Your friends took twenty and approved zero.",
     "ja": "集合写真一枚って頼まれて、エイミーの友達は20枚撮って一枚もOK出さなかった。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "You say that like we didn’t take twenty-one.",
     "ja": "21枚撮ったの忘れてない？"
    }
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_deadpan.webp",
    "text": {
     "en": "The last one was just Jade’s hand telling me to stop.",
     "ja": "最後に写ってたのは、もうやめてってジェードの手だけ。"
    }
   }
  ],
  "tea_returned_cart": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_delighted.webp",
    "text": {
     "en": "You learn a lot watching somebody return a shopping cart when it’s raining.",
     "ja": "雨の中でもカートを元に戻すか見ると、その人のこと分かるよね。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "No applause. Just wheels and character.",
     "ja": "拍手もない。車輪と人柄だけ。"
    }
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_amused.webp",
    "text": {
     "en": "Exactly. I respect a person who doesn’t need witnesses.",
     "ja": "そう。見られてなくてもやる人、好きだな。"
    }
   }
  ],
  "tea_library_holds": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_delighted.webp",
    "text": {
     "en": "I heard Xavier helps people find the book they meant, not just the title they mangled.",
     "ja": "ザビエルって、タイトルがめちゃくちゃでも探してる本を見つけてくれるんだって。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "“That blue one by a lady” is a tough assignment.",
     "ja": "「女の人が書いた青いやつ」は難題だよ。"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_playful.webp",
    "text": {
     "en": "And he doesn’t even make the face I just made.",
     "ja": "しかも今の私みたいな顔しないんだって。"
    }
   }
  ],
  "tea_bar_water": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_phone.webp",
    "text": {
     "en": "James is one of those people who puts water down before you ask for it.",
     "ja": "ジェームズって、頼む前に水置いてくれるタイプだよね。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "That counts for more than a paragraph in a bio.",
     "ja": "プロフィールの長文よりよっぽど伝わる。"
    }
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_amused.webp",
    "text": {
     "en": "Because the water is actually there.",
     "ja": "だって水は本当にそこにあるから。"
    }
   }
  ],
  "tea_tea_labels": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_delighted.webp",
    "text": {
     "en": "Christy labels the tea tins so nobody has to guess which one has caffeine.",
     "ja": "クリスティ、お茶の缶にラベル付けて、カフェイン入りが分かるようにしてる。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "A thoughtful person and a functioning filing system.",
     "ja": "思いやりがあって、整理もできる。"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_playful.webp",
    "text": {
     "en": "Honestly, a very strong combination.",
     "ja": "正直、かなり強い組み合わせね。"
    }
   }
  ],
  "tea_park_space": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_delighted.webp",
    "text": {
     "en": "Somebody at the park moved their bag off the bench without waiting to be asked.",
     "ja": "公園で、頼まれる前にベンチからバッグどけてくれた人がいたって。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "That’s a very good public-bench policy.",
     "ja": "公共のベンチの使い方として、すごくいいね。"
    }
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_amused.webp",
    "text": {
     "en": "And it didn’t even need a sign.",
     "ja": "わざわざ注意書きもいらなかった。"
    }
   }
  ],
  "tea_parking_deck_elevator": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_phone.webp",
    "text": {
     "en": "Someone had a full argument with the parking-deck voice that says “Level Three.”",
     "ja": "駐車場の「3階です」っていう音声に本気で言い返してた人がいた。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "Did the voice apologize?",
     "ja": "音声は謝った？"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_playful.webp",
    "text": {
     "en": "No. Boundaries.",
     "ja": "いいえ。ちゃんと線引きしてる。"
    }
   }
  ],
  "tea_plant_rescue": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_tea.webp",
    "text": {
     "en": "The mall plant by the escalator has been moved three times. I think it’s in witness protection.",
     "ja": "エスカレーター横の観葉植物、3回も移動した。証人保護かも。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "What did the plant see?",
     "ja": "植物は何を目撃したの？"
    }
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_amused.webp",
    "text": {
     "en": "The first version of the food court remodel.",
     "ja": "フードコート改装の初期案。"
    }
   }
  ],
  "tea_elevator_mirror": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_tea.webp",
    "text": {
     "en": "Someone thanked the elevator mirror for being nicer than the one in the fitting room.",
     "ja": "試着室よりよく見せてくれるって、エレベーターの鏡にお礼言ってた人がいた。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "That’s between them and the lighting.",
     "ja": "それは本人と照明の話だね。"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_playful.webp",
    "text": {
     "en": "Don’t tell the fitting room. It’s going through enough.",
     "ja": "試着室には内緒ね。あっちも大変だから。"
    }
   }
  ],
  "tea_seasonal_candle": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_phone.webp",
    "text": {
     "en": "The candle shop has a scent called “First Impression.” It smells like somebody cleaned five minutes before you arrived.",
     "ja": "キャンドル屋に「第一印象」って香りがある。人が来る5分前に掃除した匂い。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "Honestly, pretty accurate.",
     "ja": "正直、かなり合ってる。"
    }
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_amused.webp",
    "text": {
     "en": "The matching scent is “Don’t Open That Door.”",
     "ja": "セットの香りは「そのドア開けないで」。"
    }
   }
  ],
  "tea_loud_photo_booth": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_tea.webp",
    "text": {
     "en": "The photo booth at the mall now counts down loud enough for the whole floor to pose.",
     "ja": "モールのプリ機のカウントダウン、フロア全員がポーズ取れるくらい大きくなった。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "Did anybody pose?",
     "ja": "誰かポーズ取った？"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_playful.webp",
    "text": {
     "en": "I wasn’t going to miss my chance.",
     "ja": "せっかくのチャンス、逃せないでしょ。"
    }
   }
  ],
  "tea_extra_chair": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_tea.webp",
    "text": {
     "en": "Who keeps moving the spare chair two inches to the left?",
     "ja": "予備のイスを毎回ちょっと左にずらすの、誰？"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "Maybe you’ve got a very particular ghost.",
     "ja": "こだわりの強い幽霊かも。"
    }
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_amused.webp",
    "text": {
     "en": "If the ghost works here, it can fold towels.",
     "ja": "ここで働くならタオル畳んでほしい。"
    }
   }
  ],
  "tea_cape_pockets": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_phone.webp",
    "text": {
     "en": "Somebody asked if a salon cape could have pockets.",
     "ja": "ケープにポケット付けられないか聞かれたよ。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "What would you put in it?",
     "ja": "何入れるの？"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_playful.webp",
    "text": {
     "en": "Their phone, probably. People need access to the group chat in an emergency.",
     "ja": "たぶんスマホ。緊急時にもグループチャット見たいでしょ。"
    }
   }
  ],
  "tea_water_check": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_tea.webp",
    "text": {
     "en": "I say “is the water okay?” and every longtime client has a different face for yes.",
     "ja": "「お湯、大丈夫？」って聞くと、常連さんはみんな違う顔で大丈夫って言う。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "What face do I make?",
     "ja": "私、どんな顔してる？"
    }
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_amused.webp",
    "text": {
     "en": "You stop talking for the first time all day.",
     "ja": "その日初めてしゃべるのをやめる。"
    }
   }
  ],
  "tea_chair_squeak": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_tea.webp",
    "text": {
     "en": "This chair only squeaks when somebody gets to the best part of a story.",
     "ja": "このイス、話が一番いいところに来たときだけ鳴るの。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "Maybe it’s trying to interrupt.",
     "ja": "話に割り込みたいのかも。"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_playful.webp",
    "text": {
     "en": "Well, it can book an appointment like everybody else.",
     "ja": "なら、みんなと同じで予約してもらわないと。"
    }
   }
  ],
  "tea_before_after": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_phone.webp",
    "text": {
     "en": "The before-and-after photos always make me laugh. In the before, nobody knows where to put their hands.",
     "ja": "ビフォーアフターの写真って面白いよね。ビフォーはみんなどこに手を置けばいいか分からない。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "And after?",
     "ja": "アフターは？"
    }
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_amused.webp",
    "text": {
     "en": "Suddenly everybody has a signature pose.",
     "ja": "急に全員、決めポーズ持ってる。"
    }
   }
  ],
  "tea_calendar_promise": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_tea.webp",
    "text": {
     "en": "I heard somebody sends a calendar invite titled “trust me” with no location.",
     "ja": "場所なしで「任せて」っていう予定だけ送る人がいるって。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "I’d decline just to see if a location appeared.",
     "ja": "場所が出てくるか試しに辞退する。"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_playful.webp",
    "text": {
     "en": "Now that’s a useful feature.",
     "ja": "それは使える機能ね。"
    }
   }
  ],
  "tea_founder_hours": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_tea.webp",
    "text": {
     "en": "A profile said “building in stealth.” Their friend said it’s a spreadsheet.",
     "ja": "プロフィールに「ステルスで事業構築中」って。友達いわく、スプレッドシートだって。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "Maybe it has two tabs.",
     "ja": "タブが2つあるのかも。"
    }
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_amused.webp",
    "text": {
     "en": "Then I owe the founder an apology.",
     "ja": "なら創業者に謝らないとな。"
    }
   }
  ],
  "tea_too_many_titles": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_phone.webp",
    "text": {
     "en": "Somebody’s LoveLoop bio lists three industries and no hobbies.",
     "ja": "LoveLoopの自己紹介に業界が3つ、趣味がゼロの人がいるらしい。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "What are they like on a day off?",
     "ja": "休みの日は何してるんだろ？"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_playful.webp",
    "text": {
     "en": "He’d probably list another industry.",
     "ja": "たぶんもう一つ業界足すんじゃない。"
    }
   }
  ],
  "tea_date_audition": [
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_tea.webp",
    "text": {
     "en": "He asked what she brings to the table. Apparently he hadn’t booked a table.",
     "ja": "「君は何を提供できるの？」って食卓にたとえて聞いた人、席の予約すらしてなかったって。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "So the table was hypothetical.",
     "ja": "じゃあ食卓は仮の話ね。"
    }
   },
   {
    "character": "cameron",
    "speaker": {
     "en": "Cameron",
     "ja": "キャメロン"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cameron/cameron_amused.webp",
    "text": {
     "en": "That’s what makes it an interview, I guess.",
     "ja": "だから面接だったんじゃない。"
    }
   }
  ],
  "tea_mystery_location": [
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_tea.webp",
    "text": {
     "en": "“Surprise me” is not a date plan when both people say it.",
     "ja": "二人とも「お任せ」って言ったら、何の予定にもならないよね。"
    }
   },
   {
    "character": "amy",
    "speaker": {
     "en": "Amy",
     "ja": "エイミー"
    },
    "text": {
     "en": "What happened?",
     "ja": "で、どうなったの？"
    }
   },
   {
    "character": "cherise",
    "speaker": {
     "en": "Cherise",
     "ja": "シェリース"
    },
    "sceneSprite": "test/assets/sprites/scenes/npcs/cherise/cherise_playful.webp",
    "text": {
     "en": "They both went to different cafés and called it fate.",
     "ja": "違うカフェに行って、運命ってことにしたらしい。"
    }
   }
  ]
 },
 "services": [
  {
   "id": "consult",
   "label": {
    "en": "Style Consultation & Preview",
    "ja": "ヘア相談・試着"
   },
   "priceSLF": 0,
   "minutes": 0,
   "kind": "consult"
  },
  {
   "id": "wash_shape",
   "label": {
    "en": "Wash, Condition & Afro Shape",
    "ja": "洗髪・トリートメント・アフロの整え"
   },
   "priceSLF": 350,
   "minutes": 45,
   "kind": "care",
   "peaceGain": 10
  },
  {
   "id": "hydration",
   "label": {
    "en": "Deep Hydration & Scalp Care",
    "ja": "集中保湿・頭皮ケア"
   },
   "priceSLF": 500,
   "minutes": 60,
   "kind": "care",
   "peaceGain": 15
  },
  {
   "id": "afro_puff",
   "label": {
    "en": "Signature Afro Puff",
    "ja": "シグネチャー・アフロパフ"
   },
   "priceSLF": 650,
   "minutes": 45,
   "kind": "style",
   "requiresApproved3D": "amy_hair_002"
  },
  {
   "id": "half_up_locs",
   "label": {
    "en": "Half-Up Loc Styling",
    "ja": "ロックスのハーフアップ"
   },
   "priceSLF": 950,
   "minutes": 60,
   "kind": "style",
   "requiresApproved3D": "amy_hair_003"
  },
  {
   "id": "braided_updo",
   "label": {
    "en": "Braided Updo with Curls",
    "ja": "カール付き編み込みアップ"
   },
   "priceSLF": 1250,
   "minutes": 90,
   "kind": "style",
   "requiresApproved3D": "amy_hair_017"
  }
 ],
 "expressions": {
  "welcome": "cherise_welcome.webp",
  "consult": "cherise_consult.webp",
  "happy": "cherise_happy.webp",
  "playful": "cherise_playful.webp",
  "excited": "cherise_excited.webp",
  "love": "cherise_love.webp",
  "question": "cherise_question.webp",
  "reveal": "cherise_reveal.webp",
  "awkward_smile": "cherise_awkward_smile.webp",
  "phone": "cherise_phone.webp",
  "tea": "cherise_tea.webp",
  "shock": "cherise_shock.webp",
  "delighted": "cherise_delighted.webp"
 },
 "relationship": {
  "amy": "Longtime friend and regular. Cherise has been doing Amy’s hair for years. First visit means the first visit shown in the game, not their first meeting."
 },
 "staff": {
  "cherise": {
   "displayName": {
    "en": "Cherise",
    "ja": "シェリース"
   },
   "spriteDirectory": "test/assets/sprites/scenes/npcs/cherise/",
   "expressions": {
    "welcome": "cherise_welcome.webp",
    "consult": "cherise_consult.webp",
    "happy": "cherise_happy.webp",
    "playful": "cherise_playful.webp",
    "excited": "cherise_excited.webp",
    "love": "cherise_love.webp",
    "question": "cherise_question.webp",
    "reveal": "cherise_reveal.webp",
    "awkward_smile": "cherise_awkward_smile.webp",
    "phone": "cherise_phone.webp",
    "tea": "cherise_tea.webp",
    "shock": "cherise_shock.webp",
    "delighted": "cherise_delighted.webp"
   },
   "defaultExpression": "welcome",
   "role": "Amy’s longtime friend and regular stylist. Consults, shapes and styles."
  },
  "cameron": {
   "displayName": {
    "en": "Cameron",
    "ja": "キャメロン"
   },
   "spriteDirectory": "test/assets/sprites/scenes/npcs/cameron/",
   "expressions": {
    "welcome": "cameron_welcome.webp",
    "wash": "cameron_wash.webp",
    "amused": "cameron_amused.webp",
    "curious": "cameron_curious.webp",
    "deadpan": "cameron_deadpan.webp",
    "phone": "cameron_phone.webp",
    "tea": "cameron_tea.webp",
    "shock": "cameron_shock.webp",
    "delighted": "cameron_delighted.webp"
   },
   "defaultExpression": "welcome",
   "role": "Crown & Coil stylist who washes and conditions Amy’s hair. Amy’s longtime platonic friend. He and Jade are both into each other; neither has said so out loud."
  }
 },
 "uniform": {
  "apron": "Bright warm blush pink with square brass sliders, gold clips, two patch pockets, and pink waist tie. Cherise’s art is the reference.",
  "undershirt": "Matching brighter warm berry red, not plum; both wear the same color. Cherise’s square neck and Cameron’s henley are their cuts."
 },
 "walkIn": {
  "firstShownVisit": "first_visit",
  "returnGreeting": "return_visit",
  "note": "Cherise’s first on-screen scene remains the established-friend scene. Do not randomize paid appointments or the first visit."
 },
 "serviceFlow": {
  "consult": {
   "staff": [
    "cherise"
   ],
   "before": "cherise_style_start"
  },
  "wash_shape": {
   "staff": [
    "cameron",
    "cherise"
   ],
   "before": "rinse_start",
   "handoff": "wash_to_shape",
   "after": "after_apply"
  },
  "hydration": {
   "staff": [
    "cameron"
   ],
   "before": "rinse_start",
   "after": "hydration_done"
  },
  "afro_puff": {
   "staff": [
    "cherise"
   ],
   "before": "cherise_style_start",
   "after": "after_apply"
  },
  "half_up_locs": {
   "staff": [
    "cherise"
   ],
   "before": "cherise_style_start",
   "after": "after_apply"
  },
  "braided_updo": {
   "staff": [
    "cherise"
   ],
   "before": "cherise_style_start",
   "after": "after_apply"
  }
 },
 "talkPool": {
  "trigger": "Talk / おしゃべり",
  "buckets": {
   "cherise": {
    "staff": [
     "cherise"
    ],
    "scenes": [
     "shop_talk",
     "cherise_day_off"
    ]
   },
   "cameron": {
    "staff": [
     "cameron"
    ],
    "scenes": [
     "cam_always_peaceful",
     "cam_text_back"
    ]
   },
   "both": {
    "staff": [
     "cherise",
     "cameron"
    ],
    "scenes": [
     "duo_outside_voice",
     "duo_usual_chair",
     "duo_towel_anticipation"
    ]
   }
  },
  "selection": "On Talk, draw uniformly from the three eligible buckets, then choose a scene uniformly within the bucket. Exclude the immediately previous scene if possible. Keep one selection for the whole conversation, including language changes. Do not spend time, funds, or romance points."
 },
 "gossipEntries": [
  {
   "id": "karaoke_deposit",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_karaoke_deposit",
   "phoneMessages": [
    {
     "sender": "cherise",
     "text": {
      "en": "Someone asked if karaoke takes a security deposit for “emotional damage.”",
      "ja": "カラオケで「精神的ダメージ」に備えて保証金が要るか聞いた人がいたって。"
     }
    },
    {
     "sender": "cameron",
     "text": {
      "en": "If you’re planning to sing three breakup songs in a row, maybe it should.",
      "ja": "失恋ソングを3曲連続で入れるなら、取ったほうがいいかもね。"
     }
    }
   ]
  },
  {
   "id": "food_court_voice_note",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_food_court_voice_note",
   "phoneMessages": [
    {
     "sender": "cameron",
     "text": {
      "en": "A guy sent a six-minute voice note to ask where the food court was.",
      "ja": "フードコートの場所を聞くのに、6分のボイスメッセージ送った人がいたって。"
     }
    }
   ]
  },
  {
   "id": "plus_one",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_plus_one",
   "phoneMessages": [
    {
     "sender": "cherise",
     "text": {
      "en": "Someone brought a plus-one to a first date. Not a dog. His cousin.",
      "ja": "初デートに同伴者を連れてきた人がいたって。犬じゃなくて、いとこ。"
     }
    }
   ]
  },
  {
   "id": "mall_group_photo",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_mall_group_photo",
   "phoneMessages": [
    {
     "sender": "cameron",
     "text": {
      "en": "There are fourteen pictures in the mall group chat. Each one is of the same pigeon.",
      "ja": "モールのグループチャットに写真が14枚。全部、同じハト。"
     }
    },
    {
     "sender": "cherise",
     "text": {
      "en": "Fifteen. I got his good side.",
      "ja": "15枚。私がいい角度から撮った。"
     }
    }
   ]
  },
  {
   "id": "jay_two_am",
   "requires": {
    "kind": "defeated",
    "redFlagId": "two_am"
   },
   "scene": "tea_jay_two_am",
   "phoneMessages": [
    {
     "sender": "cherise",
     "text": {
      "en": "Jay’s “you up?” text came with no plan? Amy, don’t put that man on your calendar.",
      "ja": "ジェイの「起きてる？」に何の予定もなかったの？ エイミー、そんな人のために予定空けなくていいよ。"
     }
    }
   ]
  },
  {
   "id": "house_date",
   "requires": {
    "kind": "defeated",
    "redFlagId": "house_date"
   },
   "scene": "tea_house_date",
   "phoneMessages": [
    {
     "sender": "cameron",
     "text": {
      "en": "“Come over” again? At least the salon puts snacks out.",
      "ja": "また「うち来なよ」？ うちのサロンだってお菓子くらい出すよ。"
     }
    }
   ]
  },
  {
   "id": "lucien_reservation",
   "requires": {
    "kind": "defeated",
    "redFlagId": "lucien_reservation_mirage"
   },
   "scene": "tea_lucien_reservation",
   "phoneMessages": [
    {
     "sender": "cherise",
     "text": {
      "en": "Lucien talked a big game about reservations. Did he ever say what name the table was under?",
      "ja": "ルシアン、予約の話は大げさだったけど、何の名前で取ったかは言った？"
     }
    }
   ]
  },
  {
   "id": "adrian_too_much",
   "requires": {
    "kind": "defeated",
    "redFlagId": "love_bomber"
   },
   "scene": "tea_adrian_too_much",
   "phoneMessages": [
    {
     "sender": "cameron",
     "text": {
      "en": "I hear Adrian likes to skip ahead. You’re allowed to stay on page one.",
      "ja": "エイドリアン、先に進むのが早いらしいね。エイミーはまだ1ページ目でいいんだよ。"
     }
    }
   ]
  },
  {
   "id": "xavier_library",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_xavier_library",
   "phoneMessages": [
    {
     "sender": "cherise",
     "text": {
      "en": "I heard Xavier actually remembers which books people check out. That’s sweet.",
      "ja": "ザビエル、誰がどの本を借りたか覚えてるんだって。素敵だよね。"
     }
    }
   ]
  },
  {
   "id": "james_fries",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_james_fries",
   "phoneMessages": [
    {
     "sender": "cameron",
     "text": {
      "en": "James remembers what people order with their fries. Respect.",
      "ja": "ジェームズ、お客さんがポテトと一緒に何を頼むか覚えてるんだって。いいね。"
     }
    }
   ]
  },
  {
   "id": "christy_tea",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_christy_tea",
   "phoneMessages": [
    {
     "sender": "cherise",
     "text": {
      "en": "Christy tried a customer’s tea recommendation and came back to thank them. I notice stuff like that.",
      "ja": "クリスティ、お客さんが勧めたお茶を試して、わざわざお礼を言いに来たんだって。そういうの、いいよね。"
     }
    }
   ]
  },
  {
   "id": "andrew_park",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_andrew_park",
   "phoneMessages": [
    {
     "sender": "cameron",
     "text": {
      "en": "There’s a guy at the park who lets people sit in peace without making it awkward. That counts for a lot.",
      "ja": "公園に、黙って隣に座ってても気まずくならない人がいるんだって。それって大きいよね。"
     }
    }
   ]
  },
  {
   "id": "reservation_before",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_reservation_before",
   "phoneMessages": [
    {
     "sender": "cherise",
     "text": {
      "en": "I keep hearing about a man who treats “I know the owner” as a reservation confirmation.",
      "ja": "「オーナーと知り合い」を予約の確認だと思ってる人の話、よく聞くんだよね。"
     }
    }
   ]
  },
  {
   "id": "late_text_before",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_late_text_before",
   "phoneMessages": [
    {
     "sender": "cameron",
     "text": {
      "en": "I hear somebody’s “you up?” text goes out like a public weather alert.",
      "ja": "誰かの「起きてる？」が気象警報みたいに一斉配信されるって聞いたよ。"
     }
    }
   ]
  },
  {
   "id": "couch_before",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_couch_before",
   "phoneMessages": [
    {
     "sender": "cherise",
     "text": {
      "en": "Somebody on LoveLoop put “homebody” in his bio. Turns out he meant everybody should come to his house.",
      "ja": "LoveLoopで「インドア派」って書いてた人、みんなに自分の家まで来てほしいって意味だったらしいよ。"
     }
    }
   ]
  },
  {
   "id": "big_speech_before",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_big_speech_before",
   "phoneMessages": [
    {
     "sender": "cameron",
     "text": {
      "en": "Some guy on LoveLoop has a five-year plan for couples and a five-minute attention span.",
      "ja": "LoveLoopに、カップルの5年計画はあるのに集中力は5分しか続かない人がいるって。"
     }
    }
   ]
  },
  {
   "id": "jade_receipts",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_jade_receipts",
   "phoneMessages": [
    {
     "sender": "cherise",
     "text": {
      "en": "Jade came in with a smoothie and a folder called “for context.” I did not touch the phone.",
      "ja": "ジェードがスムージーと「参考資料」って名前のフォルダを持ってきた。私はスマホに触らなかったよ。"
     }
    }
   ]
  },
  {
   "id": "chloe_cookies",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_chloe_cookies",
   "phoneMessages": [
    {
     "sender": "cameron",
     "text": {
      "en": "Chloe dropped off cookies and said they weren’t for anybody in particular. Your name was on the box.",
      "ja": "クロエがクッキー置いてって、「誰宛てでもない」って。箱にエイミーの名前書いてあったけど。"
     }
    }
   ]
  },
  {
   "id": "min_low_key",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_min_low_key",
   "phoneMessages": [
    {
     "sender": "cherise",
     "text": {
      "en": "Min said “I don’t gossip,” then asked if the story had a part two.",
      "ja": "ミン、「噂話はしない」って言った直後に「続きあるの？」って聞いてた。"
     }
    }
   ]
  },
  {
   "id": "app_engagement",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_app_engagement",
   "phoneMessages": [
    {
     "sender": "cameron",
     "text": {
      "en": "LoveLoop asks if you’re “enjoying the app” after somebody taps Block. That’s one definition of engagement.",
      "ja": "誰かをブロックした直後にLoveLoopが「アプリを楽しんでますか？」って。関心があるといえば、そうか。"
     }
    }
   ]
  },
  {
   "id": "app_filter",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_app_filter",
   "phoneMessages": [
    {
     "sender": "cherise",
     "text": {
      "en": "LoveLoop lets you filter by height, but not “has made a reservation before.” I have notes.",
      "ja": "LoveLoop、身長では絞れるのに「予約したことがある」では絞れない。言いたいことあるわ。"
     }
    }
   ]
  },
  {
   "id": "profile_crop",
   "topicKind": "app",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_profile_crop",
   "phoneMessages": [
    {
     "sender": "cameron",
     "text": {
      "en": "Why is every group photo on LoveLoop a game of Guess Which One?",
      "ja": "LoveLoopの集合写真、なんで毎回「本人はどれ？」クイズなの？"
     }
    }
   ]
  },
  {
   "id": "algorithm_feedback",
   "topicKind": "app",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_algorithm_feedback",
   "phoneMessages": [
    {
     "sender": "cherise",
     "text": {
      "en": "The app asked why I hid somebody. None of the options were “I have eyes.”",
      "ja": "アプリに非表示の理由を聞かれたけど、「見れば分かる」って選択肢はなかった。"
     }
    }
   ]
  },
  {
   "id": "voice_prompt",
   "topicKind": "app",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_voice_prompt",
   "phoneMessages": [
    {
     "sender": "cameron",
     "text": {
      "en": "Why does a ten-second profile prompt always contain three podcast plugs?",
      "ja": "10秒のプロフィール音声に、なんでポッドキャストの宣伝が3つも入るの？"
     }
    }
   ]
  },
  {
   "id": "fish_photo",
   "topicKind": "app",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_fish_photo",
   "phoneMessages": [
    {
     "sender": "cherise",
     "text": {
      "en": "Three profiles in a row had the same fish. I think the fish is the one dating.",
      "ja": "3人連続で同じ魚の写真だった。あれ、魚のほうが相手探してるんじゃない？"
     }
    }
   ]
  },
  {
   "id": "nearby_radius",
   "topicKind": "app",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_nearby_radius",
   "phoneMessages": [
    {
     "sender": "cameron",
     "text": {
      "en": "The app called somebody forty miles away “just around the corner.”",
      "ja": "40マイル先の人を、アプリが「すぐ近く」って。"
     }
    }
   ]
  },
  {
   "id": "two_truths",
   "topicKind": "app",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_two_truths",
   "phoneMessages": [
    {
     "sender": "cherise",
     "text": {
      "en": "His Two Truths and a Lie were all about owning a boat.",
      "ja": "「2つの真実と1つの嘘」が全部、船を持ってる話だったんだって。"
     }
    }
   ]
  },
  {
   "id": "same_prompt",
   "topicKind": "app",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_same_prompt",
   "phoneMessages": [
    {
     "sender": "cameron",
     "text": {
      "en": "Everybody says their simple pleasure is “coffee and deep conversations.”",
      "ja": "みんな、小さな幸せは「コーヒーと深い会話」って書いてる。"
     }
    }
   ]
  },
  {
   "id": "push_notification",
   "topicKind": "app",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_push_notification",
   "phoneMessages": [
    {
     "sender": "cherise",
     "text": {
      "en": "LoveLoop said “someone’s waiting for you.” It was a discount on Premium.",
      "ja": "LoveLoopから「あなたを待ってる人がいます」って来た。プレミアムの割引だった。"
     }
    }
   ]
  },
  {
   "id": "outfit_committee",
   "topicKind": "friends",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_outfit_committee",
   "phoneMessages": [
    {
     "sender": "cherise",
     "text": {
      "en": "Jade asked for an outfit vote, then sent six pictures of the exact same jacket.",
      "ja": "ジェードがコーデ投票って言って、まったく同じジャケットの写真を6枚送ってきた。"
     }
    }
   ]
  },
  {
   "id": "emergency_cookie",
   "topicKind": "friends",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_emergency_cookie",
   "phoneMessages": [
    {
     "sender": "cameron",
     "text": {
      "en": "Chloe labeled a cookie “for emergencies” and put it at the front of the fridge.",
      "ja": "クロエがクッキーに「緊急用」って書いて、冷蔵庫の一番手前に置いた。"
     }
    }
   ]
  },
  {
   "id": "min_group_chat",
   "topicKind": "friends",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_min_group_chat",
   "phoneMessages": [
    {
     "sender": "cherise",
     "text": {
      "en": "Min didn’t say a word in the group chat, then reacted to every message at one in the morning.",
      "ja": "ミン、グループチャットで一言もしゃべらなかったのに、午前1時に全部にリアクションしてた。"
     }
    }
   ]
  },
  {
   "id": "mia_pickup",
   "topicKind": "friends",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_mia_pickup",
   "phoneMessages": [
    {
     "sender": "cameron",
     "text": {
      "en": "Mia said she was two minutes away. I think she was two minutes from deciding what to wear.",
      "ja": "ミアが「あと2分」って。何着るか決めるまでの2分だったと思う。"
     }
    }
   ]
  },
  {
   "id": "malik_mirror",
   "topicKind": "friends",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_malik_mirror",
   "phoneMessages": [
    {
     "sender": "cherise",
     "text": {
      "en": "Malik walked past the mirror twice and called it checking the weather.",
      "ja": "マリク、鏡の前を2回通って「天気見てただけ」って。"
     }
    }
   ]
  },
  {
   "id": "jade_exit",
   "topicKind": "friends",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_jade_exit",
   "phoneMessages": [
    {
     "sender": "cameron",
     "text": {
      "en": "Jade said she needed to leave before she started another story.",
      "ja": "ジェードが「次の話を始める前に帰らなきゃ」って。"
     }
    }
   ]
  },
  {
   "id": "chloe_purse",
   "topicKind": "friends",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_chloe_purse",
   "phoneMessages": [
    {
     "sender": "cherise",
     "text": {
      "en": "Chloe told me she only brought essentials. Her bag contained a full fork-and-knife set.",
      "ja": "クロエが「必要なものしか持ってない」って。バッグにフォークとナイフ一式入ってた。"
     }
    }
   ]
  },
  {
   "id": "friends_group_photo",
   "topicKind": "friends",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_friends_group_photo",
   "phoneMessages": [
    {
     "sender": "cameron",
     "text": {
      "en": "Somebody asked for one group photo. Your friends took twenty and approved zero.",
      "ja": "集合写真一枚って頼まれて、エイミーの友達は20枚撮って一枚もOK出さなかった。"
     }
    }
   ]
  },
  {
   "id": "returned_cart",
   "topicKind": "green",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_returned_cart",
   "phoneMessages": [
    {
     "sender": "cameron",
     "text": {
      "en": "You learn a lot watching somebody return a shopping cart when it’s raining.",
      "ja": "雨の中でもカートを元に戻すか見ると、その人のこと分かるよね。"
     }
    }
   ]
  },
  {
   "id": "library_holds",
   "topicKind": "green",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_library_holds",
   "phoneMessages": [
    {
     "sender": "cherise",
     "text": {
      "en": "I heard Xavier helps people find the book they meant, not just the title they mangled.",
      "ja": "ザビエルって、タイトルがめちゃくちゃでも探してる本を見つけてくれるんだって。"
     }
    }
   ]
  },
  {
   "id": "bar_water",
   "topicKind": "green",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_bar_water",
   "phoneMessages": [
    {
     "sender": "cameron",
     "text": {
      "en": "James is one of those people who puts water down before you ask for it.",
      "ja": "ジェームズって、頼む前に水置いてくれるタイプだよね。"
     }
    }
   ]
  },
  {
   "id": "tea_labels",
   "topicKind": "green",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_tea_labels",
   "phoneMessages": [
    {
     "sender": "cherise",
     "text": {
      "en": "Christy labels the tea tins so nobody has to guess which one has caffeine.",
      "ja": "クリスティ、お茶の缶にラベル付けて、カフェイン入りが分かるようにしてる。"
     }
    }
   ]
  },
  {
   "id": "park_space",
   "topicKind": "green",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_park_space",
   "phoneMessages": [
    {
     "sender": "cameron",
     "text": {
      "en": "Somebody at the park moved their bag off the bench without waiting to be asked.",
      "ja": "公園で、頼まれる前にベンチからバッグどけてくれた人がいたって。"
     }
    }
   ]
  },
  {
   "id": "parking_deck_elevator",
   "topicKind": "town",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_parking_deck_elevator",
   "phoneMessages": [
    {
     "sender": "cherise",
     "text": {
      "en": "Someone had a full argument with the parking-deck voice that says “Level Three.”",
      "ja": "駐車場の「3階です」っていう音声に本気で言い返してた人がいた。"
     }
    }
   ]
  },
  {
   "id": "plant_rescue",
   "topicKind": "town",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_plant_rescue",
   "phoneMessages": [
    {
     "sender": "cameron",
     "text": {
      "en": "The mall plant by the escalator has been moved three times. I think it’s in witness protection.",
      "ja": "エスカレーター横の観葉植物、3回も移動した。証人保護かも。"
     }
    }
   ]
  },
  {
   "id": "elevator_mirror",
   "topicKind": "town",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_elevator_mirror",
   "phoneMessages": [
    {
     "sender": "cherise",
     "text": {
      "en": "Someone thanked the elevator mirror for being nicer than the one in the fitting room.",
      "ja": "試着室よりよく見せてくれるって、エレベーターの鏡にお礼言ってた人がいた。"
     }
    }
   ]
  },
  {
   "id": "seasonal_candle",
   "topicKind": "town",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_seasonal_candle",
   "phoneMessages": [
    {
     "sender": "cameron",
     "text": {
      "en": "The candle shop has a scent called “First Impression.” It smells like somebody cleaned five minutes before you arrived.",
      "ja": "キャンドル屋に「第一印象」って香りがある。人が来る5分前に掃除した匂い。"
     }
    }
   ]
  },
  {
   "id": "loud_photo_booth",
   "topicKind": "town",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_loud_photo_booth",
   "phoneMessages": [
    {
     "sender": "cherise",
     "text": {
      "en": "The photo booth at the mall now counts down loud enough for the whole floor to pose.",
      "ja": "モールのプリ機のカウントダウン、フロア全員がポーズ取れるくらい大きくなった。"
     }
    }
   ]
  },
  {
   "id": "extra_chair",
   "topicKind": "salon",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_extra_chair",
   "phoneMessages": [
    {
     "sender": "cameron",
     "text": {
      "en": "Who keeps moving the spare chair two inches to the left?",
      "ja": "予備のイスを毎回ちょっと左にずらすの、誰？"
     }
    }
   ]
  },
  {
   "id": "cape_pockets",
   "topicKind": "salon",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_cape_pockets",
   "phoneMessages": [
    {
     "sender": "cherise",
     "text": {
      "en": "Somebody asked if a salon cape could have pockets.",
      "ja": "ケープにポケット付けられないか聞かれたよ。"
     }
    }
   ]
  },
  {
   "id": "water_check",
   "topicKind": "salon",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_water_check",
   "phoneMessages": [
    {
     "sender": "cameron",
     "text": {
      "en": "I say “is the water okay?” and every longtime client has a different face for yes.",
      "ja": "「お湯、大丈夫？」って聞くと、常連さんはみんな違う顔で大丈夫って言う。"
     }
    }
   ]
  },
  {
   "id": "chair_squeak",
   "topicKind": "salon",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_chair_squeak",
   "phoneMessages": [
    {
     "sender": "cherise",
     "text": {
      "en": "This chair only squeaks when somebody gets to the best part of a story.",
      "ja": "このイス、話が一番いいところに来たときだけ鳴るの。"
     }
    }
   ]
  },
  {
   "id": "before_after",
   "topicKind": "salon",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_before_after",
   "phoneMessages": [
    {
     "sender": "cameron",
     "text": {
      "en": "The before-and-after photos always make me laugh. In the before, nobody knows where to put their hands.",
      "ja": "ビフォーアフターの写真って面白いよね。ビフォーはみんなどこに手を置けばいいか分からない。"
     }
    }
   ]
  },
  {
   "id": "calendar_promise",
   "topicKind": "teaser",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_calendar_promise",
   "phoneMessages": [
    {
     "sender": "cherise",
     "text": {
      "en": "I heard somebody sends a calendar invite titled “trust me” with no location.",
      "ja": "場所なしで「任せて」っていう予定だけ送る人がいるって。"
     }
    }
   ]
  },
  {
   "id": "founder_hours",
   "topicKind": "teaser",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_founder_hours",
   "phoneMessages": [
    {
     "sender": "cameron",
     "text": {
      "en": "A profile said “building in stealth.” Their friend said it’s a spreadsheet.",
      "ja": "プロフィールに「ステルスで事業構築中」って。友達いわく、スプレッドシートだって。"
     }
    }
   ]
  },
  {
   "id": "too_many_titles",
   "topicKind": "teaser",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_too_many_titles",
   "phoneMessages": [
    {
     "sender": "cherise",
     "text": {
      "en": "Somebody’s LoveLoop bio lists three industries and no hobbies.",
      "ja": "LoveLoopの自己紹介に業界が3つ、趣味がゼロの人がいるらしい。"
     }
    }
   ]
  },
  {
   "id": "date_audition",
   "topicKind": "teaser",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_date_audition",
   "phoneMessages": [
    {
     "sender": "cameron",
     "text": {
      "en": "He asked what she brings to the table. Apparently he hadn’t booked a table.",
      "ja": "「君は何を提供できるの？」って食卓にたとえて聞いた人、席の予約すらしてなかったって。"
     }
    }
   ]
  },
  {
   "id": "mystery_location",
   "topicKind": "teaser",
   "requires": {
    "kind": "always"
   },
   "scene": "tea_mystery_location",
   "phoneMessages": [
    {
     "sender": "cherise",
     "text": {
      "en": "“Surprise me” is not a date plan when both people say it.",
      "ja": "二人とも「お任せ」って言ったら、何の予定にもならないよね。"
     }
    }
   ]
  }
 ],
 "gossipPolicy": {
  "phone": {
   "title": {
    "en": "Crown & Coil group chat",
    "ja": "Crown & Coil グループチャット"
   },
   "permission": "In-game only, read-only shop friends thread after first salon visit. Not a LoveLoop match. No real message sending, in-game push popups, romance state or rewards. Phone is optional if the current phone surface has no non-dating thread; shop gossip still works."
  },
  "shop": "On Talk, pick everyday conversation or an eligible shop rumor (start 50/50 when both exist), then choose within that lane. The ordinary conversation lane draws from the existing three solo/both buckets. Phone and shop versions of a rumor share its stable ID; avoid the last across surfaces and do not endlessly repeat. Do not reroll mid-scene.",
  "gates": {
   "defeated": "Only retrospective lines that say Amy actually finished a fight require story state.defeated.has(redFlagId). Do not use Versus wins or profile views.",
   "always": "Anonymous town tea, teasers about red-flag behaviors that do not state Amy matched or fought them, positive green-flag gossip, friend talk, and dating-app jokes may appear before the player meets anyone. Avoid secret identities (e.g. say the guy at the park rather than Andrew’s name), route outcomes and private story revelations. The in-game phone still requires a first salon visit."
  },
  "phoneTiming": "Pick at most one fresh eligible rumor per distinct salon visit. The thread can tease characters before meeting them, but never show a post-fight line until its exact story defeat is recorded. Suppress the most recent rumor across phone and shop and never duplicate phone history IDs."
 },
 "guestPortraits": {
  "jade": {
   "displayName": {
    "en": "Jade",
    "ja": "ジェード"
   },
   "source": "existing Jade mood portraits"
  },
  "malik": {
   "displayName": {
    "en": "Malik",
    "ja": "マリク"
   },
   "source": "existing Malik mood portraits"
  }
 },
 "friendVisits": {
  "sampleWhen": "Once per distinct salon visit after the first shown scene. Commit the roll on entry; the player leaving the dialogue, toggling languages or opening the phone does not reroll it. Resample on a later genuine visit.",
  "presenceWeights": [
   {
    "guests": [],
    "weight": 65
   },
   {
    "guests": [
     "jade"
    ],
    "weight": 16
   },
   {
    "guests": [
     "malik"
    ],
    "weight": 13
   },
   {
    "guests": [
     "jade",
     "malik"
    ],
    "weight": 6
   }
  ],
  "button": {
   "en": "Talk to Friends",
   "ja": "友達と話す"
  },
  "availability": "Show only if at least one guest is present. Always keep Talk to Staff separate.",
  "buckets": {
   "jade": {
    "requiresGuests": [
     "jade"
    ],
    "staff": [],
    "participants": [
     "jade"
    ],
    "scenes": [
     "jade_the_chair_angle",
     "jade_mirror_check"
    ]
   },
   "malik": {
    "requiresGuests": [
     "malik"
    ],
    "staff": [],
    "participants": [
     "malik"
    ],
    "scenes": [
     "malik_haircut_glow",
     "malik_spare_time"
    ]
   },
   "jade_malik": {
    "requiresGuests": [
     "jade",
     "malik"
    ],
    "staff": [],
    "participants": [
     "jade",
     "malik"
    ],
    "scenes": [
     "jade_malik_same_time"
    ]
   },
   "cherise_jade": {
    "requiresGuests": [
     "jade"
    ],
    "staff": [
     "cherise"
    ],
    "participants": [
     "cherise",
     "jade"
    ],
    "scenes": [
     "cherise_jade_next_week",
     "cherise_jade_warmer"
    ]
   },
   "cameron_jade": {
    "requiresGuests": [
     "jade"
    ],
    "staff": [
     "cameron"
    ],
    "participants": [
     "cameron",
     "jade"
    ],
    "scenes": [
     "cameron_jade_towels"
    ]
   },
   "cherise_malik": {
    "requiresGuests": [
     "malik"
    ],
    "staff": [
     "cherise"
    ],
    "participants": [
     "cherise",
     "malik"
    ],
    "scenes": [
     "cherise_malik_no_inch"
    ]
   },
   "cameron_malik": {
    "requiresGuests": [
     "malik"
    ],
    "staff": [
     "cameron"
    ],
    "participants": [
     "cameron",
     "malik"
    ],
    "scenes": [
     "cameron_malik_the_line"
    ]
   }
  },
  "selection": "Roll uniformly among eligible friend buckets, then among scenes within the chosen bucket; avoid replaying the immediately previous scene when another eligible scene exists. Guest scenes are unavailable from Talk to Staff and from phone gossip.",
  "canon": "Jade and Cameron have an obvious mutual crush that neither has voiced. Amy likes both as friends and never pursues Cameron; no Amy-Cameron route, triangle, rivalry or automatic Jade-Cameron relationship. Jade and Malik are friends, not a romantic pair. Malik’s existing optional Amy route remains gated behind the existing postgame and bestie unlocks; salon scenes never change route state."
 },
 "rotation": {
  "scope": "Per-save salon state, separate from romance and stats. Track seen scene IDs, the last two conversational scene IDs, last delivered rumor IDs across surfaces, last day each seen item played, and phone history IDs. Keep history across in-game days and save/load.",
  "selection": "Filter by presence, progression and time first. Prefer unseen eligible scenes across the three staff buckets or eligible friend buckets before replaying anything in that lane: draw a bucket among those still holding unseen scenes, then one eligible unseen scene. In gossip prioritize unseen IDs per save and skip the last two rumors across phone and salon; fall back to oldest seen only when no eligible unseen remains. Stable selection during a scene and language change. Never mark locked or skipped-before-display scenes as seen.",
  "phone": "Prefer no more than one new message topic per in-game day after first salon entry. Phone and in-person gossip consume the same IDs, so opening one doesn’t echo in the other. On exhaustion, skip a phone update rather than resend existing history.",
  "exhaustion": "After exhausting eligible scenes, choose the least recently heard and never two repeats in a row if more than one eligible. Rapid re-entry, reload or language switching is not a new day and cannot clear history. Use current day state; no public cheat toggle.",
  "QA": "In an isolated TEST save or dev harness, fast-forward 14+ days and exercise all presence states, repeat visits, save/reload and language toggles. Inspect IDs rather than installing any cheat in the live game. With no progression, repeat suppression should still draw non-spoiler rumors; adding a story defeat makes the matching recap eligible, not mandatory."
 }
};
