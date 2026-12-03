# د Frontend پیل

React، JavaScript، Vite او Tailwind CSS. د کاروونکي د ۲۰۲۶-۱۲-۰۳ غوښتنې له مخې
Tailwind د پخوانۍ plain CSS پرېکړې پر ځای وکارول شو. DaisyUI نه کاروو.
د ټولو source فایلونو ځای همدا موجود frontend فولډر دی؛ src/public یا نور project فولډرونه نه دي جوړ شوي.

## چلول

په همدې فولډر کې:

```powershell
npm install
npm run dev
```

هغه localhost لینک خلاص کړئ چې Vite یې ښيي؛ عموماً `http://localhost:5173` وي.
د Test React تڼۍ counter زیاتوي. دا یوازې starter دی؛ login، dashboard او backend اتصال لا نه لري.

```powershell
npm run build
npm run preview
```

Build د Vite له لارې dist جوړوي. node_modules، dist او پټ env فایلونه Git کې نه ساتو.
Node.js باید د package.json د engines شرط پوره کړي؛ دا نصب په Node 24 کې ازمویل شوی.

## فایلونه

- `index.html`: د browser لومړنی HTML او root.
- `main.jsx`: React پیلوي او CSS رااخلي.
- `App.jsx`: ساده starter component؛ راتلونکی UI له دې ځایه پیلېږي.
- `index.css`: Tailwind import او د پروژې primary/secondary رنګونه.
- `vite.config.js`: د React او Tailwind Vite plugins.
- `package.json` او `package-lock.json`: dependencies، دقیق حل شوي versions او npm commands.

Indigo `#4f46e5` د primary او Emerald `#10b981` د secondary رنګ دی.
Tailwind utilities لکه `bg-primary` او `text-secondary` همدا CSS theme variables کاروي.

رسمي اسناد: [Vite](https://vite.dev/guide/) او [Tailwind with Vite](https://tailwindcss.com/docs/installation/using-vite).
