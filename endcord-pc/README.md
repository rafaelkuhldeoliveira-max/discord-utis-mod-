# OraculoX para PC

Código da adaptação do Endcord para Windows: configurações com o nome
**OraculoX**, visual preto e carmesim e indicação das missões oficiais e do
bot voluntário. O tema é opcional em **Theme Studio → OraculoX**. Os plugins
originais da base não foram removidos.

A versão antiga do Oráculo X não foi substituída. Esta adaptação **não**
porta Fake Mute, Fake Voice ou o executor automático de Orbs. A parte da
Coleira indica o fluxo do bot oficial com autorização; o comando
`/coleira-configurar` depende da atualização separada do bot.

## Compilar e testar

Na raiz deste repositório, com Git, Node.js 24+ e pnpm 11.25.0:

```powershell
node .\endcord-pc\build.mjs
```

O script baixa uma revisão fixa da [base Endcord](https://github.com/Endcord/Endcord),
confere e aplica `oraculox.patch`, compila e roda os testes da interface
e a checagem de tipos. A saída fica em `endcord-pc/build-cache/`. O script
não instala o mod, não abre o Discord e não altera a instalação que você
já usa. Não é um instalador EXE nem um teste em conta real.

Endcord é uma modificação de terceiros; veja a licença e os avisos no
[repositório original](https://github.com/Endcord/Endcord).

## Verificação desta adaptação

O comando acima foi executado do início ao fim em Linux. A compilação, os
82 testes da interface e a checagem de tipos passaram. A validação automatizada
no Windows está configurada no GitHub Actions; isso não substitui um teste
com o Discord rodando em um PC real.

## Voz

Em **Configurações → OraculoX → Voz**, clique em **Testar microfone** para
medir o nível. Escolha **Natural**, **Rádio** ou **Robô** e ajuste graves,
médios e agudos de −12 a +12 dB. **Ouvir minha voz com efeitos** começa
desligado. Use fones para evitar microfonia; fechar a aba ou clicar em
**Parar teste** libera o microfone.

O processamento acontece só no aparelho. Não grava nem substitui o
microfone nas chamadas do Discord. Esta aba é para teste local.

A versão de PC tem português do Brasil por padrão. Os nomes oficiais
dos plugins permanecem para identificação, e textos não disponibilizados
para tradução por plugins externos podem aparecer no idioma original.
