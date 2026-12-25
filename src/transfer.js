// Wire format 1: one version character, then unpadded base64url of zlib(UTF-8 JSON).
// Shared links are readable by their recipients. This codec provides no secrecy.
(() => {
  'use strict';
  const lib = ArcadeTransferLib;
  const encoder = new TextEncoder();
  const decoder = new TextDecoder('utf-8', {fatal:true});
  // Leave room for 50,000 UTF-16 code units even with JSON control escapes.
  const maxBytes = 320 * 1024, maxChars = 450000;
  const invalid = () => { throw new Error('分享内容无效或不完整'); };

  function encode(bytes) {
    let binary = '';
    for (let i = 0; i < bytes.length; i += 8192)
      binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return '1' + btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function pack(obj) {
    if (!obj || typeof obj !== 'object') invalid();
    const json = JSON.stringify(obj);
    if (!json || json.length > maxBytes) invalid();
    const bytes = encoder.encode(json);
    if (bytes.length > maxBytes) invalid();
    return encode(lib.deflate(bytes, {level:9}));
  }

  function unpack(value) {
    if (typeof value !== 'string' || value.length > maxChars ||
        !/^1[A-Za-z0-9_-]+$/.test(value) || value.length % 4 === 2) invalid();
    const raw = atob(value.slice(1).replace(/-/g, '+').replace(/_/g, '/'));
    const input = Uint8Array.from(raw, c => c.charCodeAt(0));
    if (encode(input) !== value) invalid();

    // One bounded inflate call. Reject truncated, corrupt, oversized or concatenated streams.
    const s = new lib.ZStream();
    if (lib.zlibInflateInit(s) !== lib.Z_OK) invalid();
    try {
      s.input = input;
      s.avail_in = input.length;
      s.output = new Uint8Array(maxBytes + 1);
      s.avail_out = s.output.length;
      if (lib.zlibInflate(s, lib.Z_FINISH) !== lib.Z_STREAM_END ||
          s.avail_in !== 0 || s.next_out > maxBytes) invalid();
      const obj = JSON.parse(decoder.decode(s.output.subarray(0, s.next_out)));
      if (!obj || typeof obj !== 'object') invalid();
      return obj;
    } finally {
      lib.zlibInflateEnd(s);
    }
  }

  function qr(url) {
    if (typeof url !== 'string' || !url.trim() || url.length > 2953) return '';
    const bytes = encoder.encode(url);
    if (bytes.length > 2953) return '';
    try {
      // The QR library accepts a binary string. Convert non-ASCII links to UTF-8 first.
      const code = lib.qrcode(0, bytes.length <= 2331 ? 'M' : 'L');
      code.addData(String.fromCharCode(...bytes), 'Byte');
      code.make();
      const n = code.getModuleCount(), size = n + 8;
      // One segment per dark run. Keep a solid four-module quiet zone on all sides.
      let path = '';
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n;) {
          if (!code.isDark(y, x)) { x++; continue; }
          const begin = x++;
          while (x < n && code.isDark(y, x)) x++;
          path += 'M' + (begin + 4) + ' ' + (y + 4) + 'H' + (x + 4) + 'v1H' + (begin + 4) + 'z';
        }
      }
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + size + ' ' + size +
        '" shape-rendering="crispEdges" role="img" aria-label="游戏二维码">' +
        '<rect width="100%" height="100%" fill="white"/><path fill="black" d="' + path + '"/></svg>';
    } catch { return ''; }
  }
  window.Transfer = Object.freeze({pack, unpack, qr});
})();
