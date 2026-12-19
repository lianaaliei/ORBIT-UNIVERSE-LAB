/* ORBIT share codec: LZ-string's URI-safe LZW compression (MIT, after Pieroxy's lz-string), inlined so share links work offline. */
(function () {
  "use strict";
  var KEY = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-$";
  var REV = {};
  for (var k = 0; k < KEY.length; k++) REV[KEY.charAt(k)] = k;
  var has = Object.prototype.hasOwnProperty;

  function compress(src) {
    if (src == null) return "";
    src = String(src);
    var BITS = 6, dict = {}, toCreate = {}, c, wc, w = "", enlargeIn = 2, dictSize = 3, numBits = 2, out = [], val = 0, pos = 0;
    function put(v, n) {
      for (var i = 0; i < n; i++) {
        val = (val << 1) | (v & 1);
        if (pos === BITS - 1) { pos = 0; out.push(KEY.charAt(val)); val = 0; } else pos++;
        v >>= 1;
      }
    }
    function grow() { enlargeIn--; if (enlargeIn === 0) { enlargeIn = Math.pow(2, numBits); numBits++; } }
    function emit(word) {
      if (has.call(toCreate, word)) {
        var code = word.charCodeAt(0);
        if (code < 256) { put(0, numBits); put(code, 8); } else { put(1, numBits); put(code, 16); }
        grow();
        delete toCreate[word];
      } else put(dict[word], numBits);
      grow();
    }
    for (var ii = 0; ii < src.length; ii++) {
      c = src.charAt(ii);
      if (!has.call(dict, c)) { dict[c] = dictSize++; toCreate[c] = true; }
      wc = w + c;
      if (has.call(dict, wc)) w = wc;
      else { emit(w); dict[wc] = dictSize++; w = c; }
    }
    if (w !== "") emit(w);
    put(2, numBits);
    while (true) {
      val = val << 1;
      if (pos === BITS - 1) { out.push(KEY.charAt(val)); break; } else pos++;
    }
    return out.join("");
  }

  function decompress(input) {
    if (input == null) return "";
    input = String(input).replace(/ /g, "+");
    if (input === "") return null;
    var RESET = 32, length = input.length;
    function next(i) { var v = REV[input.charAt(i)]; return v == null ? 0 : v; }
    var dict = [0, 1, 2], enlargeIn = 4, dictSize = 4, numBits = 3, entry, result = [], w, c;
    var data = { val: next(0), position: RESET, index: 1 };
    function read(n) {
      var bits = 0, max = Math.pow(2, n), power = 1;
      while (power !== max) {
        var b = data.val & data.position;
        data.position >>= 1;
        if (data.position === 0) { data.position = RESET; data.val = next(data.index++); }
        bits |= (b > 0 ? 1 : 0) * power;
        power <<= 1;
      }
      return bits;
    }
    switch (read(2)) {
      case 0: c = String.fromCharCode(read(8)); break;
      case 1: c = String.fromCharCode(read(16)); break;
      default: return "";
    }
    dict[3] = c; w = c; result.push(c);
    while (true) {
      if (data.index > length) return null;
      c = read(numBits);
      if (c === 0) { dict[dictSize++] = String.fromCharCode(read(8)); c = dictSize - 1; enlargeIn--; }
      else if (c === 1) { dict[dictSize++] = String.fromCharCode(read(16)); c = dictSize - 1; enlargeIn--; }
      else if (c === 2) return result.join("");
      if (enlargeIn === 0) { enlargeIn = Math.pow(2, numBits); numBits++; }
      if (dict[c]) entry = dict[c];
      else if (c === dictSize) entry = w + w.charAt(0);
      else return null;
      result.push(entry);
      dict[dictSize++] = w + entry.charAt(0);
      enlargeIn--;
      w = entry;
      if (enlargeIn === 0) { enlargeIn = Math.pow(2, numBits); numBits++; }
    }
  }

  var api = { compress: compress, decompress: decompress };
  if (typeof window !== "undefined" && window.ORBIT) window.ORBIT.lz = api;
  if (typeof module !== "undefined") module.exports = api;
})();
