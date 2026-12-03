import {defineConfig} from 'vite';import {fileURLToPath} from 'node:url';
export default defineConfig({root:fileURLToPath(new URL('.',import.meta.url)),build:{outDir:'../dist',emptyOutDir:true},server:{host:'0.0.0.0',proxy:{'/api':'http://localhost:4000','/live':{target:'ws://localhost:4000',ws:true}},fs:{allow:[fileURLToPath(new URL('..',import.meta.url))]}}});
