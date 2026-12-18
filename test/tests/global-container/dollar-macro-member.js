//=== /js-libs/Foo/DOM.js
Foo.DOM = {};
Foo.DOM.$$_documentScroll = null;
alert(Foo.DOM.$$_documentScroll);

//=== /js-libs/Foo/index.js
var Foo = {};

//=== /js-libs/.dresscode
//: .

//===
var R = typeof R === 'undefined' ? {} : R;
var Foo = {};
R['Foo'] = Foo;
R['Foo.DOM'] = {};
R['Foo.DOM'].Foo_DOM_documentScroll = null;
alert(R['Foo.DOM'].Foo_DOM_documentScroll);
