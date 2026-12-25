// Optional. Run from a temporary directory after:
// npm install --ignore-scripts --no-audit --no-fund esbuild@0.27.0 pako@3.0.3 qrcode-generator@2.0.4
// node /absolute/path/to/src/vendor/rebuild.mjs
import {createRequire} from 'node:module'
import {readFileSync, writeFileSync} from 'node:fs'
import {resolve} from 'node:path'

const modules = createRequire(resolve('build.cjs'))
const {buildSync} = modules('esbuild')
const read = path => readFileSync('node_modules/' + path, 'utf8')
const versions = {'esbuild':'0.27.0','pako':'3.0.3','qrcode-generator':'2.0.4'}
for(const [name, version] of Object.entries(versions)){
  if(JSON.parse(read(name+'/package.json')).version !== version) throw Error(name+'@'+version+' required')
}

const mit = read('pako/LICENSE').trim()
const map = JSON.parse(read('pako/dist/pako.mjs.map'))
const zlib = map.sourcesContent.find(s=>s.includes('Jean-loup Gailly')).split('\n\n')[0].replace(/^\/\/ ?/gm,'')
const qr = mit.replace(/^Copyright .+$/m, 'Copyright (c) 2009 Kazuhiko Arase')
const license = [
  'Browser bundle, combined and minified with esbuild 0.27.0. Upstream code unchanged.',
  'pako 3.0.3 · https://github.com/nodeca/pako\n'+mit, 'zlib port included in pako\n'+zlib,
  'qrcode-generator 2.0.4 · https://github.com/kazuhikoarase/qrcode-generator\n'+
  'The word "QR Code" is a registered trademark of DENSO WAVE INCORPORATED.\n'+qr
].join('\n\n')
const source = `
  export {deflate, ZStream, zlibInflateInit, zlibInflate, zlibInflateEnd, Z_OK, Z_FINISH, Z_STREAM_END} from 'pako';
  export {qrcode} from 'qrcode-generator';
`
const bundle = buildSync({
  stdin:{contents:source,resolveDir:process.cwd()}, platform:'browser', target:'es2018',
  bundle:true, minify:true, format:'iife', globalName:'ArcadeTransferLib',
  banner:{js:'/*!\n'+license+'\n*/'}, write:false
}).outputFiles[0].text
if(/<\/script/i.test(bundle)) throw Error('Bundle cannot be embedded')
writeFileSync(new URL('LICENSES.txt',import.meta.url),license+'\n')
writeFileSync(new URL('transfer.min.js',import.meta.url),bundle)
