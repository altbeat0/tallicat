/* Everything the cat says. Add, change or delete lines freely, then run: node tools/stamp.js
   Keep a line under about 40 letters so it fits in the bubble. {name} is a subject and {n} is a number. */
(function (root) {
  'use strict';
  const LINES = {
    // When the app opens, and when poked. Late is 12-4 am, dawn is 4-7 am.
    greet: {
      late: ['still awake?', 'why are we up?', 'it\u2019s tomorrow already', 'psst. go to bed', 'the moon says hi', 'oh. it\u2019s you. at this hour'],
      dawn: ['you\u2019re up early!', 'is it morning?', 'even the birds are asleep', 'early cat gets the fish', 'the sun isn\u2019t up yet...', 'wow. dawn.'],
      morning: ['morning!', 'good meowning', 'rise and shine-ish', 'big stretch!', 'breakfast first', 'new day, new nap'],
      midday: ['oh, hello', 'hi hi', 'almost lunch', 'you came back!', 'hey you'],
      lunch: ['is it lunch?', 'did you bring fish?', 'hello from my nap', 'good afternoon', 'smells like lunch'],
      afternoon: ['oh, hello', 'done for the day?', 'how was today?', 'tea time?', 'hi. I was not asleep'],
      evening: ['evening!', 'long day?', 'you made it home', 'feet up now', 'hello again', 'nice sunset, no?'],
      night: ['getting sleepy', 'nearly bedtime', 'one last check?', 'hello, night owl', 'hat on. sleep mode', 'quiet out tonight']
    },
    time: {
      late: ['sleep. it\u2019s free', 'your bed misses you', 'nothing good happens at 3 am', 'the reading can wait', 'I have a hat for this', 'close the app, close your eyes', 'tomorrow-you says please sleep', 'even I sleep at night', 'one more reel? no.', 'water, then bed', 'it\u2019s so late it\u2019s early', 'shhh', 'are you studying or scrolling?', 'I\u2019ll guard the app. go sleep', 'ninni a rhi', 'soi soi krleta hu', 'maggi bana do na', 'good nighty'],
      dawn: ['the milk isn\u2019t even here yet', 'five more minutes?', 'go back to bed. I would', 'peaceful, isn\u2019t it', 'yawn', 'did you sleep at all?', 'first one up gets the window', 'stretch with me', 'too early for opinions', 'paanch minute aur'],
      morning: ['chai first', 'did you eat?', 'bag, keys, ID card', 'don\u2019t forget your charger', 'today looks nappable', 'I\u2019ve been up for ages. lie.', 'sunny spot located', 'you look awake. impressive', 'one paw at a time', 'big stretch. try it', 'okay. we can do this', 'paanch minute aur'],
      midday: ['sit up straight. not me, you', 'drink some water', 'is it nap time yet?', 'halfway to lunch', 'I\u2019m busy. can\u2019t you tell?', 'the sun moved. so must I', 'mid-morning snack?', 'loaf mode', 'blink twice if you\u2019re bored', 'you\u2019re doing fine', 'bhuku lgi'],
      lunch: ['share your lunch?', 'eat something', 'food, then nap', 'I smell samosas', 'post-lunch sleepiness is real', 'I had fish. in my dream', 'a nap is basically dessert', 'full belly, slow brain', 'canteen or home food?', 'don\u2019t skip lunch', 'camp burger khaana hai', 'daily burger khaana hai', 'bhuku lgi', 'ek bite dedo na', 'blockbuster chalein kya', 'vaishali? line lambi hogi'],
      afternoon: ['the afternoon is for lying down', 'almost done', 'the sunny spot is gone', 'snack?', 'stretch your legs', 'home time soon', 'I did a lot today. lie.', 'traffic already?', 'hang in there', 'chai pila do', 'abhi khaya tha. phir bhuku', 'kd chalte', 'mastani pilao na'],
      evening: ['long day, huh', 'shoes off', 'tell me about your day', 'dinner?', 'you\u2019ve earned a sit', 'belly up. try it', 'call your people', 'is that dinner I smell?', 'no more thinking today', 'rest is productive', 'good job today', 'camp burger khaana hai', 'daily burger khaana hai', 'high spirits jaungi', 'bhuku lgi', 'momo khaane chalein?', 'blockbuster chalein kya', 'FC road chalein?'],
      night: ['bedtime soon', 'phone down soon?', 'pack your bag for tomorrow', 'set your alarm', 'brush your teeth', 'last scroll. promise?', 'one more page, then sleep', 'I\u2019m already in my hat', 'dream of fish', 'today is over. well done', 'charge your phone', 'lights out?', 'ninni a rhi', 'soi soi krleta hu', 'good nighty', 'godi mein soi soi', 'kal se pakka padhai']
    },
    // Only on days with college.
    college: {
      dawn: ['first lecture isn\u2019t for hours', 'you could still go back to bed'],
      morning: ['off to college?', 'don\u2019t be late', 'front bench or back bench?', 'save me a seat', 'say \u201cpresent\u201d for me', 'which lecture is first?', 'got your notes?', 'aaj college nhi jaana'],
      midday: ['shouldn\u2019t you be in class?', 'which lecture is this?', 'look up. sir is looking', 'phone under the desk?', 'I won\u2019t tell sir', 'pretend to take notes', 'nod. it helps', 'proxy laga do na', 'kd chalte'],
      lunch: ['bunk the next one? hmm', 'back to class soon', 'free lecture? nap', 'who\u2019s taking the next one?', 'lecture mein ninni a gyi', 'kd chalte', 'bunk karke goodluck?'],
      afternoon: ['last lecture. be brave', 'did sir come today?', 'any free lectures?', 'mark it before you forget', 'lecture mein ninni a gyi', 'kd chalte'],
      evening: ['anything cancelled today?', 'did you get the notes?'],
      night: ['college tomorrow?', 'what\u2019s first tomorrow?']
    },
    // Sundays, holidays and days with nothing on.
    off: ['no college. bliss', 'nap day', 'we rest today', 'nothing to mark. nothing to do', 'horizontal is the plan', 'no lectures, only vibes', 'today I am a rug', 'do something fun', 'day off. belly up', 'I cleared my schedule', 'nobody say \u201cassignment\u201d', 'soi soi krleta hu'],
    weekday: [
      ['Sunday is for lying down', 'tomorrow is Monday. sorry', 'slow Sunday', 'lazy day approved', 'Sunday scaries? pet me', 'tekdi pe sunset?'],
      ['Monday. ugh', 'Mondays should be illegal', 'we begin again', 'I don\u2019t do Mondays', 'one Monday at a time', 'aaj college nhi jaana'],
      ['Tuesday. still?', 'Tuesday is Monday again', 'it\u2019s only Tuesday', 'fishy Tuesday'],
      ['halfway there!', 'Wednesday. the middle bit', 'downhill from here', 'hump day. I am the hump'],
      ['almost Friday', 'Thursday. so close', 'Friday\u2019s little sibling', 'one more push'],
      ['Friday!', 'smells like the weekend', 'Friday mood', 'we made it. nearly', 'high spirits jaungi'],
      ['who has college on a Saturday?', 'Saturday. half a holiday', 'weekend-ish', 'one more day, then Sunday', 'high spirits jaungi', 'sinhagad chalein?']
    ],
    // Special days, as month-day.
    date: {
      '01-01': ['happy new year!', 'new year, same nap', 'resolution: more naps'],
      '01-26': ['happy Republic Day!', 'parade, then nap'],
      '02-14': ['be my valentine? bring fish', 'I love you. and tuna', 'hearts everywhere'],
      '02-29': ['a whole extra day to nap', 'leap day!'],
      '04-01': ['attendance is 100%. kidding', 'I\u2019m a dog. april fool', 'trust nobody today'],
      '08-08': ['it\u2019s International Cat Day!', 'my day. treats, please', 'today, you serve me'],
      '08-15': ['happy Independence Day!', 'flags up, paws up'],
      '10-02': ['happy Gandhi Jayanti', 'a peaceful day. a peaceful nap'],
      '10-31': ['boo', 'I\u2019m a spooky cat', 'trick or tuna'],
      '12-24': ['is that a tree? can I climb it?', 'almost Christmas'],
      '12-25': ['merry Christmas!', 'I got you a nap', 'who left tinsel here?'],
      '12-31': ['last nap of the year', 'see you next year. tomorrow', 'you got through a whole year']
    },
    // By month, 1 to 12.
    season: {
      1: ['blanket weather', 'bit chilly. share?'], 2: ['perfect sunbathing weather'], 3: ['getting warm. hmm', 'floor is still cool'],
      4: ['too hot for fur', 'fan on, please', 'mango season soon'], 5: ['mangoes!', 'I am melting', 'so hot. so flat'],
      6: ['is that rain?', 'umbrella!', 'I hate wet paws'], 7: ['rain. nap weather', 'chai and rain', 'trains running?', 'sinhagad. bhutta. baarish'],
      8: ['still raining', 'wet socks are the worst'], 9: ['one last rain?', 'puddles. no thanks'], 10: ['October heat. why', 'smells like festivals'],
      11: ['nice breeze', 'sweets? for me?'], 12: ['cosy season', 'blanket. now', 'year-end nap']
    },
    // Any time at all.
    chat: ['mrrp?', 'meow', 'prrt', 'boop', 'yes?', 'hm?', 'you called?', 'pet me instead', 'scratch my chin', 'behind the ears, please', 'five more minutes', 'I was busy. sleeping', 'do you have fish?', 'fish?', 'I saw a bird once', 'knocks your pen off the desk', 'that box looks comfy', 'I sit where I like', 'you\u2019re warm. stay', 'I like you', 'don\u2019t tell the dog', 'I work here', 'employee of the month', 'I do the maths, you do the walking', 'you can do this', 'proud of you, by the way', 'small steps count', 'one lecture at a time', 'I believe in you. sleepily', 'be nice to yourself', 'tail says hello', 'stop poking. or don\u2019t', 'paws off. okay, paws on', 'camp burger khaana hai', 'daily burger khaana hai', 'bhuku lgi', 'momo khaane chalein?', 'maggi bana do na', 'godi mein soi soi', 'blockbuster chalein kya', 'kd chalte', 'mastani pilao na', 'kayani se shrewsbury laana'],
    // Talking in its sleep.
    dream: ['mmm... fish', 'zzz... present, sir...', 'five more minutes...', '...proxy...', '*snore*', '*twitch*', '...come back, bird...', '...seventy percent...', '...no... not an 8 am...', '...so many samosas...', '...I can fly...', '...who moved my box...', '...mine...', '*tiny snore*', '...roll number... nine lives...', '...biscuit...', '...not the vacuum...', 'ninni a rhi', 'soi soi krleta hu', 'paanch minute aur'],
    nightDream: ['...counting sheep... one... fish...', '*very deep snore*', '...moon...', '...shhh... sleeping...', '...goodnight...', '...warm...'],

    // What it says in the middle of something. The names match scenes.js.
    scene: {
      ball: ['mine', 'throw it', 'again. again!', 'the ball started it', 'I nearly had it', 'where did it go?'],
      pounce: ['shh. I\u2019m invisible', 'wait for it...', 'the red dot is back', 'today I catch it', 'don\u2019t move'],
      box: ['this is my box', 'I fit. I sit', 'you can\u2019t see me', 'best house ever', 'five stars. would sit again'],
      wash: ['getting ready', 'don\u2019t look, I\u2019m bathing', 'behind the ears too', 'almost clean', 'I woke up like this'],
      chase: ['come back here!', 'so fast. so fast', 'it\u2019s getting away!', 'zoom', 'cardio, I guess'],
      stroll: ['just walking', 'evening walk', 'I live over there', 'don\u2019t follow me. okay, follow me', 'going nowhere. slowly', 'bas tekdi tak'],
      close: ['hi', 'whatcha doing?', 'is that your phone?', 'I can see your attendance', 'too close?', 'boop'],
      hi5: ['high five!', 'let me in', 'what\u2019s this button?', 'I left a paw print. sorry', 'touch it. it\u2019s soft'],
      glass: ['what happens if I...', 'it was too close to the edge', 'watch this', 'don\u2019t say no. too late', 'just checking gravity', 'nobody saw that'],
      fish: ['dinner and a show', 'we\u2019re just talking', 'hello, small friend', 'I would never. probably', 'round and round', 'does it know I\u2019m here?'],
      rain: ['I don\u2019t do wet', 'baarish!', 'is college cancelled?', 'share the umbrella?', 'pakode?', 'my paws are damp'],
      away: ['not talking to you', 'I\u2019m not upset. I\u2019m facing the wall', 'say sorry', 'hmph', 'okay, one pet. one', 'I need to go to KD'],
      study: ['shh. studying', 'I\u2019ve read this line four times', 'highlighting everything', 'is this in the syllabus?', 'one more page', 'page 1 of 900', 'I understand none of this', 'exam tomorrow? no? phew', 'I\u2019ll make notes. later', 'bare act. bare minimum', 'kal se pakka padhai', 'I need to go to KD', 'kd chalte'],
      sleepy: ['nnngh', 'who invented 8 am?', 'eyes open. brain closed', 'is it... Tuesday?', 'don\u2019t talk to me yet', 'I\u2019m up. I\u2019m up...', 'yaaawn', 'loading... please wait', 'this mug is my friend', 'just resting my eyes', 'why is the sun so loud', 'ninni a rhi', 'soi soi krleta hu', 'paanch minute aur', 'godi mein soi soi', 'aaj college nhi jaana'],
      coffee: ['dip... and crunch', 'the biscuit fell in. nooo', 'slurp', 'three seconds. no longer', 'want a biscuit?', 'one sip, one thought', 'ahhh', 'break time is sacred', 'too hot. too hot. okay', 'chai pila do'],
      binge: ['one more episode', 'am I still watching? YES', 'just till the cliffhanger', 'no spoilers!', 'it\u2019s only 40 minutes', 'shh, this is the good part', 'he did WHAT?', 'season 3 by sunrise', 'pass the popcorn', 'skip intro', 'I\u2019ll sleep when it ends', 'nobody look at the clock', 'kal se pakka padhai', 'maggi bana do na'],
      sad: ['this song gets me', 'sniff', 'I\u2019m fine. it\u2019s the onions', 'play it again', 'nobody understands. except you', 'just one more sad song', 'the bridge always makes me cry', 'rain would be nice right now', 'it\u2019ll feel better tomorrow', 'okay. I needed that', 'text a friend. I did', 'sit with me a minute', 'I need to go to KD'],
      hungry: ['FOOD', 'is it lunch yet?', 'my tummy said something', 'fish fish fish', 'I haven\u2019t eaten in 20 minutes', 'bowl: empty. me: also', 'who cooked? can I have it?', 'I could eat a bench', 'biryani. I smell biryani', 'hurry up, noon!', 'grrrumble', 'camp burger khaana hai', 'daily burger khaana hai', 'bhuku lgi', 'feed me, counsel', 'maggi bana do na', 'momo khaane chalein?', 'ek bite dedo na', 'abhi khaya tha. phir bhuku', 'blockbuster chalein kya', 'garden vada pav?', 'goodluck. bun maska. abhi', 'vaishali ka SPDP...', 'marz-o-rin ka sandwich pls', 'misal. extra teekha'],
      fat: ['so... full...', 'I regret nothing', 'I live here now', 'don\u2019t make me laugh', 'one more bite? okay', 'roll me home', 'burp. excuse me', 'worth it', 'is there dessert?', 'I am a circle', 'nobody move me', 'lunch won', 'abhi khaya tha. phir bhuku', 'diet kal se', 'goodluck mein zyada ho gaya'],
      fancy: ['who\u2019s paying?', 'how\u2019s my hat?', 'too much? never', 'daahling', 'high spirits jaungi'],
      gym: ['one more rep!', 'hnnnggg', 'leg day. all four', 'do you even lift?', 'I can feel it. everywhere', 'gains, then grains', 'spot me!', 'new year, new cat', 'is it over?', 'protein? fish.', 'sweating like a dog', 'mirror selfie after this', 'diet kal se'],
      date: ['act normal', 'does my fur look okay?', 'two straws. bold', 'we\u2019re just friends. purr', 'they like naps too!', 'don\u2019t embarrass me', 'shhh, I\u2019m on a date', 'I ordered the fish', 'give us a minute?', 'is this going well?', 'love is... sharing dessert', 'bun maska share karein?'],
      drunk: ['hic', 'I love you. no, I LOVE you', 'the floor is moving. rude', 'I\u2019m not drunk. you\u2019re drunk', 'who\u2019s driving? not me', 'I can still do the maths. 70 is a number', 'one more. for the road I\u2019m lying on', 'I\u2019m texting my ex-owner', 'why are there two of you?', 'I have never been more sober', 'water. bring me water', 'high spirits jaungi', 'camp burger khaana hai'],
      sick: ['achoo!', 'I have a cold', 'medicine tastes awful', 'soup, please', 'don\u2019t come close', 'is this a medical?', 'can I get a certificate?', 'sniffle', 'everything is spinning', 'blanket. more blanket', 'I\u2019ll be okay. rest helps', 'chai pila do', 'godi mein soi soi'],
      loo: ['occupied!', 'do you MIND?', 'a little privacy?', 'knock first!', 'five more minutes in here', 'it\u2019s the only quiet place', 'good article, this', 'look away!', 'we\u2019re out of paper. nooo', 'don\u2019t judge me', 'this never happened']
    },

    // How the attendance is going.
    unmarked: ['mark today?', 'today isn\u2019t filled in', 'tell me about today\u2019s lectures', 'did you go today? mark it', 'I need today\u2019s report'],
    unmarkedNight: ['mark today before you sleep', 'today\u2019s still empty', 'mark it now, forget it later'],
    marked: ['today\u2019s all marked', 'nothing left to do today', 'paperwork complete', 'today: sorted'],
    low: ['{name} needs you', 'go see {name}', '{name} is feeling lonely', '{name} first, naps later', 'be nice to {name}'],
    edge: ['don\u2019t skip {name}', '{name} is right on the line', 'careful with {name}', 'no bunking {name}'],
    safe: ['you\u2019re safe. nap?', 'looking good', 'all above the line', 'you can breathe', 'comfortable. like me'],
    great: ['are you a front bencher?', 'top of the class', 'sir knows your name, no?', 'you\u2019ve earned a day off'],
    streak: ['{n} days filled in a row', '{n} days! don\u2019t stop now', '{n}-day streak. nice'],
    gaps: ['{n} old days are still empty', 'remember those {n} missed days?', '{n} days need filling in'],
    end: ['{n} days to go', 'only {n} days left', '{n} more days. we can do it'],
    endSoon: ['last day!', 'final day. go go go'],
    planGood: ['I like this plan', 'this could work', 'cunning', 'approved. stamp', 'sneaky. I like it'],
    planBad: ['{name} needs more', 'add some {name}', 'not enough {name} yet', 'hmm. {name}?'],
    setup: ['type your subjects', 'hi! I\u2019m new here too', 'what are we studying?', 'names first, naps later'],

    // Reactions.
    attended: ['good human', 'present!', 'nice', 'one more', 'gold star', 'well done', 'yes!', 'you went!'],
    missed: ['I saw that', 'nap instead?', 'bold.', 'noted.', 'it happens', 'I won\u2019t tell', 'hope it was a good nap', 'no judgement. some judgement', 'next time', 'proxy laga do na'],
    done: ['all done!', 'that\u2019s today sorted', 'done. nap time', 'finished! pets, please', 'neat and tidy', 'stamp, stamp, filed'],
    doneStreak: ['all done! {n} days in a row', '{n} days in a row!', '{n}-day streak! purrr'],
    doneNight: ['done. now sleep', 'all marked. goodnight', 'good. bed.', 'good nighty'],
    allMissed: ['a full day off, huh', 'whole day? wow', 'rest day. noted', 'tomorrow, maybe'],
    fell: ['{name} went under!', 'uh oh. {name}!', '{name} is in trouble', 'nooo, {name}'],
    rose: ['{name} is safe again!', 'welcome back, {name}', '{name} made it!', 'phew. {name}'],
    planning: ['let me get my glasses', 'ooh, scheming', 'planning time', 'what\u2019s the strategy?', 'glasses on. go', 'let\u2019s be clever'],
    planOver: ['glasses off', 'good planning', 'forgetting all of that', 'back to napping'],
    holiday: ['holiday!', 'finally', 'nap day', 'sunglasses on', 'no college? purrfect', 'beach? no? okay'],
    stroke: ['purrr', 'prrrrr', 'yes. there', 'don\u2019t stop', 'mmm', 'more, please', 'left a bit', 'purr purr', 'best human'],
    // Tapped in different places.
    ear: ['that tickles', 'flick', 'I heard that', 'careful, that\u2019s my good ear', 'kaan chhodo'],
    nose: ['boop', 'my nose!', 'boop accepted', 'it\u2019s wet. sorry', 'who did that?'],
    sneeze: ['ACHOO', 'a-a-ACHOO', 'see what you did?'],
    cheek: ['mmf', 'my cheeks!', 'squishy, I know', 'gaal mat kheecho'],
    tail: ['NOT the tail', 'hey!', 'that\u2019s attached!', 'who said you could?', 'poonch nahi!'],
    paw: ['my paw goes on top', 'no, mine on top', 'I win', 'shake?', 'gentle. they\u2019re toe beans'],
    trap: ['it was a trap', 'got you!', 'mine now', 'kick kick kick', 'you fell for it'],
    friend: ['hey. that\u2019s my date', 'we were having a moment', 'hands off', 'say hi, then go'],
    fetch: ['MINE', 'I\u2019ll get it!', 'gooo', 'come back!'],
    hide: ['nobody\u2019s here', 'just a box', 'you saw nothing'],
    missed2: ['so close', 'it moved!', 'nearly had it'],
    moon: ['make a wish', 'shh. moon', 'so big tonight'],
    prop: ['it fell', 'gravity did that', 'oops', 'it was like that already', 'I regret nothing', 'wasn\u2019t me'],
    held: ['so... warm...', 'don\u2019t move your hand', 'five minutes...', 'ninni a rhi'],
    woken: ['hm? what?', 'I wasn\u2019t asleep', 'why did you stop?', 'put it back'],
    long: ['I\u2019m looong', 'how tall am I?', 'put me down', 'stretchy'],
    flat: ['pancake', 'too heavy', 'I live here now', 'squish'],
    tricks: ['that\u2019s everything I do!', 'again, from the top?', 'you\u2019ve seen it all'],
    belly: ['belly. yes', 'don\u2019t you dare stop', 'I\u2019m melting', 'okay you win', 'purrrrrrr', 'this is the spot', 'soi soi krleta hu'],
    sulk: ['hmph.', 'enough.', 'I\u2019m telling sir', 'nope. rolling over', 'personal space!', 'rude.', 'I need to go to KD'],
    butterfly: ['ooh', 'butterfly!', 'come back!', 'I could catch it. I won\u2019t', 'pretty'],
    firefly: ['tiny light!', 'ooh, sparkly', 'a star fell', 'follow it?'],
    whee: ['wheee', 'boing', 'whoa', 'again!', 'stretchy!'],
    back: ['long time no see!', 'I missed you', 'where were you?', '{n} days! I counted', 'kahan gayab ho?'],
    again: ['back again?', 'you again. good', 'can\u2019t stay away, huh', 'miss me already?']
  };

  const slot = (h) => (h < 4 ? 'late' : h < 7 ? 'dawn' : h < 10 ? 'morning' : h < 13 ? 'midday' : h < 15 ? 'lunch' : h < 18 ? 'afternoon' : h < 21 ? 'evening' : 'night');

  // Goes through a whole list in random order before anything comes up again.
  const bags = new Map(), last = [];
  function draw(list, fill) {
    if (!list || !list.length) return '';
    let bag = bags.get(list);
    if (!bag || !bag.length) {
      bag = list.slice();
      for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
      bags.set(list, bag);
    }
    let at = bag.findIndex((x) => !last.includes(x)); if (at < 0) at = 0;
    const line = bag.splice(at, 1)[0];
    last.push(line); if (last.length > 12) last.shift();
    return line.replace('{name}', (fill && fill.name) || '').replace('{n}', (fill && fill.n) || '');
  }

  // Something fitting for right now. Special days and the time of day come up most.
  function small(d, off) {
    const s = slot(d.getHours()), key = String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const from = [[LINES.time[s], 5], [LINES.chat, 3], [LINES.weekday[d.getDay()], 2], [LINES.season[d.getMonth() + 1], 1]];
    if (LINES.date[key]) from.push([LINES.date[key], 6]);
    if (off) from.push([LINES.off, 3]); else if (LINES.college[s]) from.push([LINES.college[s], 3]);
    const some = from.filter((x) => x[0].length);
    let n = Math.random() * some.reduce((x, y) => x + y[1], 0);
    return draw((some.find((x) => (n -= x[1]) < 0) || [])[0]);
  }
  function hello(d) {
    const key = String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    return draw((LINES.date[key] || []).length ? LINES.date[key] : LINES.greet[slot(d.getHours())]);
  }

  const api = { LINES, slot, draw, small, hello };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CatTalk = api;
})(typeof self !== 'undefined' ? self : this);
