import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {deflateSync, inflateSync} from 'node:zlib'

const js = ['vendor/transfer.min', 'transfer'].map(id =>
  readFileSync(new URL('../src/'+id+'.js', import.meta.url),'utf8')).join('\n;\n')
assert.doesNotMatch(js, /<\/script/i)
const {pack, unpack, qr} = new Function('window', js+'\nreturn window.Transfer;')({})
const sample = {
  title:'二年级 · 口算拔河', game:'tug', seconds:90, sound:true, control:'host',
  text:'1 + 2|3|4|5|6\n八个三是多少？|24|12|8|6|三八二十四\n哪种是水果？|🍑|🫑|🥦|🥕'
}
const deck = Array.from({length:200}, (_,n)=>'第'+n+'题'+'一'.repeat(16)+'|甲|乙|丙|丁|'+'解析'.repeat(32)).join('\n')
for (const obj of [sample, [1,2,'tug'], {text:'元'.repeat(50000)}, {text:'\0'.repeat(50000)},
  {text:deck}, {text:'⚽️🌟 \ud800 <script> #\t | \n ||'}]) {
  const encoded = pack(obj)
  assert.match(encoded,/^1[A-Za-z0-9_-]+$/)
  assert.deepEqual(unpack(encoded),obj)
  assert.deepEqual(JSON.parse(inflateSync(Buffer.from(encoded.slice(1),'base64url'))),obj)
}
const encode = input => '1' + deflateSync(input).toString('base64url')
const valid = pack(sample)
const damaged = Buffer.from(valid.slice(1),'base64url')
damaged[damaged.length-1] ^= 1
assert.throws(()=>pack({text:'题'.repeat(330000)}))
for (const bad of ['',undefined,42,null,{},'1abc+/',valid+'=',valid+'\n','2'+valid.slice(1),
  valid.slice(0,-1),'1'+damaged.toString('base64url'),valid+'AAAA',encode('not json'),encode('1'),
  encode('null'),encode(JSON.stringify({text:'x'.repeat(4*1024*1024)})),'1'+'a'.repeat(450000),
  encode(Buffer.from([123,34,255,34,58,49,125]))]) assert.throws(()=>unpack(bad))
const base = 'https://example.org/play/'
const urls = [base+'math-tug', base+'#'+valid, base+'#'+pack({text:deck}), base+'#自定义⚽️']
for (const bad of [null, {}, '', ' ', 'x'.repeat(2954), '课'.repeat(985)]) assert.equal(qr(bad),'')
for (const url of urls) {
  const svg = qr(url)
  assert.match(svg,/^<svg .*viewBox="0 0 (\d+) \1"/)
  assert.match(svg,/<rect .*fill="white".*<path fill="black"/)
  assert.ok(!svg.includes(url))
}
assert.ok(qr('x'.repeat(2953)).endsWith('</svg>'))
console.log('Transfer: JSON round trips, error/size checks and QR format passed.')

// Independent image round trip: install jsqr@1.4.0 and @resvg/resvg-js@2.6.2
// in a temporary directory, set NODE_PATH to its node_modules and append --scan.
if(process.argv.includes('--scan')){
  const require = createRequire(import.meta.url)
  const {Resvg} = require('@resvg/resvg-js')
  const scan = require('jsqr')
  for(const url of urls){
    const svg = qr(url)
    const image = new Resvg(svg,{fitTo:{mode:'zoom',value:5}}).render()
    const result = scan(new Uint8ClampedArray(image.pixels),image.width,image.height)
    assert.equal(result?.data,url)
    console.log('Scanned',Buffer.byteLength(url),'bytes from',image.width+' × '+image.height,'SVG raster.')
  }
}
