//=== /js-dev/index.js
var a = My.Resources['image.png'];
var b = My.Resources['1bot.svg'];
var c = My.Resources.image;
My.Resources['sounds/revertdeck.mp3'].datauri('url(%s)');

//=== /js-dev/.dresscode
//: ../js-libs

//=== /js-libs/My/index.js
var My = {};

//=== /js-libs/My/Resources.js
My.Resources = {};
My.Resources['image.png'] = 'image';
My.Resources['1bot.svg'] = '1bot';
My.Resources['sounds/revertdeck.mp3'] = 'revertdeck';

//=== /js-libs/.dresscode
//: .

//===
var R = typeof R === 'undefined' ? {} : R;
var My = {};
R['My'] = My;
R['My.Resources'] = {};
R['My.Resources.1bot.svg'] = '1bot';
R['My.Resources.image.png'] = 'image';
R['My.Resources.sounds/revertdeck.mp3'] = 'revertdeck';
var a = R['My.Resources.image.png'];
var b = R['My.Resources.1bot.svg'];
var c = R['My.Resources'].image;
R['My.Resources.sounds/revertdeck.mp3'].datauri('url(%s)');
