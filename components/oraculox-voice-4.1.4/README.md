# OraculoX 4.1.4: núcleo de voz para revisão

Esta pasta reúne separadamente o núcleo de processamento de áudio (presets, equalizador e Grave DJ), preferências e a lógica de seleção/restauração do roteamento do Voicemeeter, com seus testes. Não é um instalador, não modifica a versão publicada para Windows e não contém o adaptador nativo ou o painel completo do Discord.

## Testar

Dentro desta pasta, com Node.js 26:

```sh
npm install
npm test
```

A suíte equivalente no Windows passou em 15 de 15 casos, incluindo restauração da entrada, dispositivos ausentes ou duplicados e proteção contra retorno de áudio. O Grave DJ também foi avaliado no navegador com um sinal sintético. Ainda falta repetir a passagem pelo B1 no Voicemeeter neste ambiente e validar a escuta em uma chamada com outra pessoa.

## Como a versão integrada foi projetada

É preciso instalar o Voicemeeter primeiro. No painel Voz, o usuário escolhe o microfone se necessário e clica em **Ativar envio para chamada**. O roteamento usa o B1 e a saída do Discord continua nos fones ou alto-falantes. O botão **Parar** encerra a sessão e restaura a entrada anterior sem sobrescrever uma troca de entrada feita manualmente durante a sessão. A revisão isolada não altera estados de mudo.
