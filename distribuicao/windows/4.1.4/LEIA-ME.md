# Voz OraculoX 4.1.4

No Windows x64, instale o Voicemeeter pelo site https://voicemeeter.com/ e reinicie o computador. O painel detecta a instalacao padrao em Program Files/VB/Voicemeeter ou Program Files (x86)/VB/Voicemeeter.

1. No Discord, escolha seus fones ou alto-falantes fisicos como dispositivo de saida, explicitamente.
2. Abra OraculoX > Voz e clique em Carregar dispositivos.
3. Escolha seu microfone fisico. Quando ha apenas um, o painel o seleciona automaticamente.
4. Marque Enviar efeitos para a chamada e clique em Ativar envio para chamada.
5. Escolha os efeitos. Ative Grave DJ e ajuste sua intensidade de 0 a 100%.
6. Clique em Parar para encerrar a captura e restaurar o roteamento e a entrada anterior do Discord.

O mod inicia o Voicemeeter instalado em segundo plano, reserva B1 para a faixa virtual principal, desliga a mistura de outras faixas nesse barramento e seleciona o microfone B1 do Discord. Durante o uso, nao encaminhe outros aplicativos para a entrada virtual principal: eles tambem entrariam nessa faixa.

Alteracoes manuais posteriores sao preservadas quando o valor atual difere daquele aplicado pelo mod. Os ajustes sao salvos por conta neste computador; o microfone nunca inicia sozinho apos reabrir o cliente. O monitoramento local e opcional; use fones.

Este recurso requer o cliente desktop Windows x64. Nao foi implementado no Android/iPhone. Instalar o driver do Voicemeeter e uma etapa feita pela pessoa; o painel oferece o link oficial e detecta a instalacao, sem instalar drivers silenciosamente.

## Compilar e testar

Execute na raiz da fonte, com as dependencias do projeto instaladas:

```powershell
node --test test/oraculox-voice.test.mjs test/oraculox-voice-route.test.mjs test/oraculox-voice-auto-route.test.mjs
node node_modules/typescript/bin/tsc --noEmit --pretty false
node test/ui.mjs
node test/oraculox-voice-render.mjs
node --require=./scripts/suppressExperimentalWarnings.js scripts/build/build.mjs --standalone --disable-updater
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/buildOraculoXInstaller.ps1 -OutputDirectory artifacts/OraculoX-voz-integrada-4.1.4
```

Os testes locais abaixo usam o Voicemeeter real e alteram temporariamente seu roteamento, restaurando-o ao finalizar. O segundo envia um tom sintetico apenas pelo dispositivo virtual e captura B1. Nenhum abre chamada ou captura o microfone fisico:

```powershell
node test/oraculox-voicemeeter-local.mjs
node test/oraculox-voice-loopback.mjs
```

O teste de renderizacao usa Chrome/Edge instalado e puppeteer-core para verificar o DSP real com OfflineAudioContext. Testes simulados de dispositivos e testes locais de B1 nao substituem a verificacao auditiva de outra pessoa em uma chamada.
