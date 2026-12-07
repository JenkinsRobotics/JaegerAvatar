// The guided reels, as the Studio wrote them: a title for each beat and its line, with [feelings] and [moves] in
// brackets. reelScene.ts turns a beat into a scene for the pack on stage; "Nori" becomes the avatar's own name.
export type Beat = [title: string, markup: string];
export type Reel = { title: string; beats: Beat[] };

export const SHOWTIME: Reel = { title: 'Showtime', beats: [
  ['Hello', "[joy] [wave] Hi, I'm Nori! Let me show you what this rig can do."],
  ['A full turn', "[excited] [spin] When I'm excited, everything lifts, and I just can't help spinning around!"],
  ['Big feelings', "[sad] When I'm sad, it all sinks down. [sigh] [angry] And I can get really grumpy!"],
  ['Shock', '[surprised] Oh! [gasp] [scared] What was that? [confused] Wait, what? [shrug]'],
  ['Thinking', '[thinking] [hmm] Let me think. [smug] Oh, I know. [wink]'],
  ['Love', "[love] [heart] You're my favorite person. [shy] Sorry, that was a lot. [giggle]"],
  ['A song', '[laugh] [singing] [dance] [sing] Tiny little lights are glowing, wires humming soft and low. [/sing]'],
  ['Thank you', '[joy] [bow] Ta da! Thanks for watching, and thank you so much for having me.'],
] };

export const FACE_REEL: Reel = { title: 'Face reel', beats: [
  ['Hello', "[joy] [wake] Hi, I'm Nori! All of me is in these two eyes."],
  ['Sparkle', "[excited] [sparkle] When I'm excited, I light right up!"],
  ['Feelings', "[sad] When I'm sad, it all sinks down. [sigh] [angry] And I can get really grumpy!"],
  ['Shock', '[surprised] Oh! [gasp] [scared] What was that? [confused] Wait, what?'],
  ['Attitude', '[smug] [sideeye] Oh, I saw that. [roll] Really?'],
  ['Love', "[love] [heart] You're my favorite person. [shy] [peek] Sorry, that was a lot."],
  ['A song', '[singing] [groove] [sing] Tiny little lights are glowing, wires humming soft and low. [/sing]'],
  ['Good night', '[sleepy] [doze] And now, a little nap. [joy] [wake] Just kidding! [wink]'],
] };

export const FINALE = 'You light up my day. Stay here close to me.';
