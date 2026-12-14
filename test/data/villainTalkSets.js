// The villains' conversation sets: six pictures each (neutral, smug, menacing, upset, defeated, triumphant).
// Art: ChatGPT, sent by Amber on Dec 14 2026 ("I had the chat create conversation sprites for the villains").
// Files: assets/portraits/talk_additions/<id>/ (see the README there). The two bosses are not here: their sets were
// already in the game (assets/portraits/talk/bosses/), and the copies in this pack are the same pictures.
// Every path is written out in full on purpose: the test-copy builder only carries art that the code names.
//
// Jay keeps the neutral picture Amber sent for him the same day (his prologue picture); his other five are from this set.
// Derrick's neutral had white cut-out leftovers between his dreads; the copy in the folder has them cleaned off.
export const VILLAIN_TALK_SETS = {
  two_am: {   // Jay
    neutral: 'test/assets/portraits/talk/two_am_dec14/neutral.webp',
    smug: 'test/assets/portraits/talk_additions/two_am/smug.webp',
    menacing: 'test/assets/portraits/talk_additions/two_am/menacing.webp',
    upset: 'test/assets/portraits/talk_additions/two_am/upset.webp',
    defeated: 'test/assets/portraits/talk_additions/two_am/defeated.webp',
    triumphant: 'test/assets/portraits/talk_additions/two_am/triumphant.webp'
  },
  preference: {   // Connor
    neutral: 'test/assets/portraits/talk_additions/preference/neutral.webp',
    smug: 'test/assets/portraits/talk_additions/preference/smug.webp',
    menacing: 'test/assets/portraits/talk_additions/preference/menacing.webp',
    upset: 'test/assets/portraits/talk_additions/preference/upset.webp',
    defeated: 'test/assets/portraits/talk_additions/preference/defeated.webp',
    triumphant: 'test/assets/portraits/talk_additions/preference/triumphant.webp'
  },
  coworker: {   // Ethan
    neutral: 'test/assets/portraits/talk_additions/coworker/neutral.webp',
    smug: 'test/assets/portraits/talk_additions/coworker/smug.webp',
    menacing: 'test/assets/portraits/talk_additions/coworker/menacing.webp',
    upset: 'test/assets/portraits/talk_additions/coworker/upset.webp',
    defeated: 'test/assets/portraits/talk_additions/coworker/defeated.webp',
    triumphant: 'test/assets/portraits/talk_additions/coworker/triumphant.webp'
  },
  house_date: {   // Terrence
    neutral: 'test/assets/portraits/talk_additions/house_date/neutral.webp',
    smug: 'test/assets/portraits/talk_additions/house_date/smug.webp',
    menacing: 'test/assets/portraits/talk_additions/house_date/menacing.webp',
    upset: 'test/assets/portraits/talk_additions/house_date/upset.webp',
    defeated: 'test/assets/portraits/talk_additions/house_date/defeated.webp',
    triumphant: 'test/assets/portraits/talk_additions/house_date/triumphant.webp'
  },
  demon: {   // Dante
    neutral: 'test/assets/portraits/talk_additions/demon/neutral.webp',
    smug: 'test/assets/portraits/talk_additions/demon/smug.webp',
    menacing: 'test/assets/portraits/talk_additions/demon/menacing.webp',
    upset: 'test/assets/portraits/talk_additions/demon/upset.webp',
    defeated: 'test/assets/portraits/talk_additions/demon/defeated.webp',
    triumphant: 'test/assets/portraits/talk_additions/demon/triumphant.webp'
  },
  broke_dreamer: {   // Joey
    neutral: 'test/assets/portraits/talk_additions/broke_dreamer/neutral.webp',
    smug: 'test/assets/portraits/talk_additions/broke_dreamer/smug.webp',
    menacing: 'test/assets/portraits/talk_additions/broke_dreamer/menacing.webp',
    upset: 'test/assets/portraits/talk_additions/broke_dreamer/upset.webp',
    defeated: 'test/assets/portraits/talk_additions/broke_dreamer/defeated.webp',
    triumphant: 'test/assets/portraits/talk_additions/broke_dreamer/triumphant.webp'
  },
  millionaire: {   // Marquis
    neutral: 'test/assets/portraits/talk_additions/millionaire/neutral.webp',
    smug: 'test/assets/portraits/talk_additions/millionaire/smug.webp',
    menacing: 'test/assets/portraits/talk_additions/millionaire/menacing.webp',
    upset: 'test/assets/portraits/talk_additions/millionaire/upset.webp',
    defeated: 'test/assets/portraits/talk_additions/millionaire/defeated.webp',
    triumphant: 'test/assets/portraits/talk_additions/millionaire/triumphant.webp'
  },
  body_bag: {   // Reggie
    neutral: 'test/assets/portraits/talk_additions/body_bag/neutral.webp',
    smug: 'test/assets/portraits/talk_additions/body_bag/smug.webp',
    menacing: 'test/assets/portraits/talk_additions/body_bag/menacing.webp',
    upset: 'test/assets/portraits/talk_additions/body_bag/upset.webp',
    defeated: 'test/assets/portraits/talk_additions/body_bag/defeated.webp',
    triumphant: 'test/assets/portraits/talk_additions/body_bag/triumphant.webp'
  },
  dark_humor: {   // Derrick
    neutral: 'test/assets/portraits/talk_additions/dark_humor/neutral.webp',
    smug: 'test/assets/portraits/talk_additions/dark_humor/smug.webp',
    menacing: 'test/assets/portraits/talk_additions/dark_humor/menacing.webp',
    upset: 'test/assets/portraits/talk_additions/dark_humor/upset.webp',
    defeated: 'test/assets/portraits/talk_additions/dark_humor/defeated.webp',
    triumphant: 'test/assets/portraits/talk_additions/dark_humor/triumphant.webp'
  },
  old_young: {   // Victor
    neutral: 'test/assets/portraits/talk_additions/old_young/neutral.webp',
    smug: 'test/assets/portraits/talk_additions/old_young/smug.webp',
    menacing: 'test/assets/portraits/talk_additions/old_young/menacing.webp',
    upset: 'test/assets/portraits/talk_additions/old_young/upset.webp',
    defeated: 'test/assets/portraits/talk_additions/old_young/defeated.webp',
    triumphant: 'test/assets/portraits/talk_additions/old_young/triumphant.webp'
  },
  lucien_reservation_mirage: {   // Lucien
    neutral: 'test/assets/portraits/talk_additions/lucien_reservation_mirage/neutral.webp',
    smug: 'test/assets/portraits/talk_additions/lucien_reservation_mirage/smug.webp',
    menacing: 'test/assets/portraits/talk_additions/lucien_reservation_mirage/menacing.webp',
    upset: 'test/assets/portraits/talk_additions/lucien_reservation_mirage/upset.webp',
    defeated: 'test/assets/portraits/talk_additions/lucien_reservation_mirage/defeated.webp',
    triumphant: 'test/assets/portraits/talk_additions/lucien_reservation_mirage/triumphant.webp'
  },
  nico_boundary_pusher: {   // Nico
    neutral: 'test/assets/portraits/talk_additions/nico_boundary_pusher/neutral.webp',
    smug: 'test/assets/portraits/talk_additions/nico_boundary_pusher/smug.webp',
    menacing: 'test/assets/portraits/talk_additions/nico_boundary_pusher/menacing.webp',
    upset: 'test/assets/portraits/talk_additions/nico_boundary_pusher/upset.webp',
    defeated: 'test/assets/portraits/talk_additions/nico_boundary_pusher/defeated.webp',
    triumphant: 'test/assets/portraits/talk_additions/nico_boundary_pusher/triumphant.webp'
  },
  blake_disruptor: {   // Blake
    neutral: 'test/assets/portraits/talk_additions/blake_disruptor/neutral.webp',
    smug: 'test/assets/portraits/talk_additions/blake_disruptor/smug.webp',
    menacing: 'test/assets/portraits/talk_additions/blake_disruptor/menacing.webp',
    upset: 'test/assets/portraits/talk_additions/blake_disruptor/upset.webp',
    defeated: 'test/assets/portraits/talk_additions/blake_disruptor/defeated.webp',
    triumphant: 'test/assets/portraits/talk_additions/blake_disruptor/triumphant.webp'
  },
  julian_softboi_savior: {   // Julian
    neutral: 'test/assets/portraits/talk_additions/julian_softboi_savior/neutral.webp',
    smug: 'test/assets/portraits/talk_additions/julian_softboi_savior/smug.webp',
    menacing: 'test/assets/portraits/talk_additions/julian_softboi_savior/menacing.webp',
    upset: 'test/assets/portraits/talk_additions/julian_softboi_savior/upset.webp',
    defeated: 'test/assets/portraits/talk_additions/julian_softboi_savior/defeated.webp',
    triumphant: 'test/assets/portraits/talk_additions/julian_softboi_savior/triumphant.webp'
  },
  love_bomber: {   // Adrian
    neutral: 'test/assets/portraits/talk_additions/love_bomber/neutral.webp',
    smug: 'test/assets/portraits/talk_additions/love_bomber/smug.webp',
    menacing: 'test/assets/portraits/talk_additions/love_bomber/menacing.webp',
    upset: 'test/assets/portraits/talk_additions/love_bomber/upset.webp',
    defeated: 'test/assets/portraits/talk_additions/love_bomber/defeated.webp',
    triumphant: 'test/assets/portraits/talk_additions/love_bomber/triumphant.webp'
  },
  ivy_mercer: {   // Ivy
    neutral: 'test/assets/portraits/talk_additions/ivy_mercer/neutral.webp',
    smug: 'test/assets/portraits/talk_additions/ivy_mercer/smug.webp',
    menacing: 'test/assets/portraits/talk_additions/ivy_mercer/menacing.webp',
    upset: 'test/assets/portraits/talk_additions/ivy_mercer/upset.webp',
    defeated: 'test/assets/portraits/talk_additions/ivy_mercer/defeated.webp',
    triumphant: 'test/assets/portraits/talk_additions/ivy_mercer/triumphant.webp'
  },
  simone_brooks: {   // Simone
    neutral: 'test/assets/portraits/talk_additions/simone_brooks/neutral.webp',
    smug: 'test/assets/portraits/talk_additions/simone_brooks/smug.webp',
    menacing: 'test/assets/portraits/talk_additions/simone_brooks/menacing.webp',
    upset: 'test/assets/portraits/talk_additions/simone_brooks/upset.webp',
    defeated: 'test/assets/portraits/talk_additions/simone_brooks/defeated.webp',
    triumphant: 'test/assets/portraits/talk_additions/simone_brooks/triumphant.webp'
  },
  camila_reyes: {   // Camila
    neutral: 'test/assets/portraits/talk_additions/camila_reyes/neutral.webp',
    smug: 'test/assets/portraits/talk_additions/camila_reyes/smug.webp',
    menacing: 'test/assets/portraits/talk_additions/camila_reyes/menacing.webp',
    upset: 'test/assets/portraits/talk_additions/camila_reyes/upset.webp',
    defeated: 'test/assets/portraits/talk_additions/camila_reyes/defeated.webp',
    triumphant: 'test/assets/portraits/talk_additions/camila_reyes/triumphant.webp'
  },
  normal_fake: {   // Evan
    neutral: 'test/assets/portraits/talk_additions/normal_fake/neutral.webp',
    smug: 'test/assets/portraits/talk_additions/normal_fake/smug.webp',
    menacing: 'test/assets/portraits/talk_additions/normal_fake/menacing.webp',
    upset: 'test/assets/portraits/talk_additions/normal_fake/upset.webp',
    defeated: 'test/assets/portraits/talk_additions/normal_fake/defeated.webp',
    triumphant: 'test/assets/portraits/talk_additions/normal_fake/triumphant.webp'
  }
};

// How the game's usual six moods map onto a villain set (ChatGPT's notes with the art). A villain has no "determined"
// picture, so that one shows neutral. defeated and triumphant are never chosen by guesswork: only a tagged line shows them.
export const VILLAIN_MOOD_ALIAS = {amused: 'smug', skeptical: 'smug', uncomfortable: 'upset', angry: 'menacing'};

// The mood of each line the villains speak around their fights, picked by reading the line (Claude, Dec 14; for Amber to
// overrule). Keyed by the line's English text, like data/lineMoods.js. After Amy wins, the loser's last word is "defeated".
export const VILLAIN_LINE_MOODS = {
  two_am: {
    "wyd": "neutral",
    "come thru": "smug",
    "ur so dramatic lol": "smug",
    "whatever, ur loss lol": "defeated"
  },
  preference: {
    "You're so exotic. I mean that as a compliment. I just — I love your culture.": "smug",
    "It's just my preference! You look like Beyoncé. That's a compliment.": "neutral",
    "You're being too sensitive. It's not a fetish, it's a preference!": "upset",
    "You're just like the others. You can't handle a real preference.": "defeated"
  },
  coworker: {
    "We have such a connection at work, you know? Nobody gets me like you do.": "neutral",
    "I was thinking — we should do something after hours. Just us. Off the clock.": "smug",
    "You're overreacting. Can't two coworkers just... vibe?": "upset",
    "This is going to be awkward at work tomorrow.": "defeated"
  },
  house_date: {
    "Why go out when my couch is right here? I got Netflix. I got DoorDash. What more do you need?": "smug",
    "Going out is so expensive. Come on, we can just chill. Bare minimum, maximum comfort.": "neutral",
    "That's efficiency, babe.": "smug",
    "So... DoorDash?": "defeated"
  },
  demon: {
    "I'm just fighting my demons right now. You wouldn't understand.": "neutral",
    "If you can't handle me at my worst, you don't deserve me at my best.": "menacing",
    "You don't believe in me. Nobody believes in me. I have to fight everything alone.": "upset",
    "I'll always be fighting my demons...": "defeated"
  },
  broke_dreamer: {
    "I'm about to blow up. Like, any day now. You just gotta invest in me — emotionally.": "smug",
    "You don't support dreams! That's the problem. Nobody supports the vision.": "upset",
    "Basic standards are betraying art, Amy.": "neutral",
    "You'll see. One day I'll make it. And you'll wish you invested.": "defeated"
  },
  millionaire: {
    "I don't like to talk about money. It's tacky. But I'm doing very well for myself.": "neutral",
    "This watch? Patek. Subtle. Quiet luxury. You wouldn't know.": "smug",
    "That's called being financially responsible.": "upset",
    "You don't know what you're missing. I'm a catch.": "defeated"
  },
  body_bag: {
    "Don't be scared. It's just a parking lot. I know a spot.": "neutral",
    "It's intimate. Come on. Don't be like that.": "menacing",
    "You're overreacting. I'm a nice guy!": "upset",
    "You're making a mistake. I'm a nice guy!": "defeated"
  },
  dark_humor: {
    "What, you can't take a joke? It's dark humor. It's my coping mechanism.": "smug",
    "I'm just kidding! God, you're so sensitive. Schrödinger's joke — it's funny until you don't laugh.": "neutral",
    "You're killing my vibe. I thought you were cool.": "upset",
    "Can't you take a joke? It was just a joke...": "defeated"
  },
  old_young: {
    "You're so mature for your age. That's why I like you. You're not like other girls your age.": "smug",
    "Age is just a number. I have the energy of a twenty-five-year-old.": "neutral",
    "I could give you everything a young man can't. Stability. Experience. Maturity.": "smug",
    "You'll come around. They always do.": "defeated"
  },
  lucien_reservation_mirage: {
    "I know a place. It's exclusive. I made a reservation.": "smug",
    "I'm a busy man, Amy. These things take time. I have connections.": "neutral",
    "You're being difficult. I'm trying to give you an experience.": "upset",
    "I'll get that reservation. Just you wait.": "defeated"
  },
  nico_boundary_pusher: {
    "Relax, I'm just playing. Why are you so tense?": "smug",
    "I was just testing! It's how I flirt. No big deal.": "neutral",
    "You're overreacting. I'm a good guy. I respect women.": "upset",
    "I was just playing... I didn't mean anything by it.": "defeated"
  },
  blake_disruptor: {
    "I'm building something huge. It's going to disrupt everything. You should get in early.": "smug",
    "Revenue is a lagging indicator! We're pre-revenue. Pre-everything. It's called vision.": "neutral",
    "You just don't get the vision. When this moons, you'll regret not being early.": "upset",
    "You'll regret this when we moon.": "defeated"
  },
  julian_softboi_savior: {
    "I want to hold space for you. I see you. I honor your journey.": "neutral",
    "I'm just deeply in touch with my emotions. I do the work. I read the books.": "smug",
    "You're triggering me right now. This is my healing era. I need patience.": "upset",
    "I need to process this. This is part of my healing journey.": "defeated"
  },
  love_bomber: {
    "I just care about you SO much, Amy. You know that, right? Like, I have never felt this way about anyone.": "neutral",
    "Nobody will love you like I do. Nobody. You're mine. Forever.": "menacing",
    "Forever. I already told my mom about you. I changed my phone wallpaper. I deleted all my other contacts. For you.": "smug",
    "Because you're the only one who matters. I just want to show you how much I care.": "neutral",
    "Time is a construct. Love is real. And what I feel for you is the most real thing I've ever—": "upset",
    "You don't understand. This is how I show love. If you can't handle someone caring THIS much, then maybe you're the one with commitment issues.": "menacing",
    "You don't get it. I was going to give you everything. I was going to be your whole world. How could you throw that away?": "upset",
    "You'll regret this. Nobody will ever love you the way I did. Nobody.": "menacing",
    "...You'll be back. They always come back.": "defeated"
  },
  ivy_mercer: {
    "Consistency is such a heavy word, don't you think? I prefer... mystery.": "neutral",
    "You're so impatient. Beautiful things take time. I'm worth the wait.": "smug",
    "The trail went nowhere beautifully...": "defeated"
  },
  simone_brooks: {
    "So, are you actually queer? Because I need to know. Prove you belong here.": "menacing",
    "I'm just protecting our community. Not everyone belongs.": "smug",
    "Maybe you do belong here. Maybe.": "defeated"
  },
  camila_reyes: {
    "No face, no case. I don't do labels. We're just... vibing.": "smug",
    "It's called a soft launch! It's romantic. You should be flattered.": "upset",
    "I'll soft launch the next one. No hard feelings.": "defeated"
  },
  normal_fake: {
    "I'm just a normal guy. I like coffee, movies, long walks. No drama.": "neutral",
    "I'm a good guy! I open doors. I pay for dinner. I don't play games.": "smug",
    "You're reading too much into this. I'm the most normal guy you'll ever meet.": "menacing",
    "I really am a good guy. You'll see.": "defeated"
  }
};
