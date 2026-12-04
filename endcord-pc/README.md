# OraculoX para PC

Código da adaptação do Endcord para Windows: configurações com o nome
**OraculoX**, visual preto e carmesim e indicação das missões oficiais e do
bot voluntário. O estúdio de temas também inclui a predefinição **OraculoX**.

No menu principal de mensagens diretas, **Oraculo Orbs** aparece abaixo de **Missões**.
Logo abaixo, **OraculoX** abre o painel integrado ao Endcord com as abas Painel, Missões, Amigos, Servidores, Otimizações e Diversos.
Abra **Oraculo Orbs** para consultar o saldo de Orbs,
filtre pelo status e acompanhe o prazo e o progresso de cada objetivo. **Abrir central de missões** leva à tela oficial
de participação e coleta. A distribuição usa esse painel de leitura no lugar do Questify.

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
medir o nível. Escolha **Natural**, **Voz feminina** (+4 semitons),
**Voz masculina** (−4 semitons), **Rádio** ou **Robô**. Ative **Grave de DJ**
para reforçar os graves em até 8 dB com qualquer voz. Ajuste também graves,
médios e agudos de −12 a +12 dB. **Ouvir minha voz com efeitos** começa
desligado. Use fones para evitar microfonia; fechar a aba ou clicar em
**Parar teste** libera o microfone.

O processamento acontece só no aparelho. Não grava nem substitui o
microfone nas chamadas do Discord. Esta aba é para teste local.

A versão de PC usa português do Brasil por padrão. Procure extensões pelo nome
em português ou pelo identificador original. Nomes de campanhas e recompensas
são exibidos no idioma em que o Discord os fornece.

## Pacote do instalador para Windows

Execute **OraculoX-Installer.exe** e deixe marcada a opção **Abrir o Discord
automaticamente ao terminar**. Depois, use o atalho habitual do Discord.
Se a conexão cair em **Checking for updates**, deixe a janela aberta para o
atualizador oficial tentar de novo assim que o serviço estiver acessível.

O pacote de download do GitHub Actions inclui `OraculoX-Installer.exe`,
a fonte das alterações em `codigo-fonte/`, as telas do instalador e
o SHA-256 do executável. É um instalador sem assinatura Authenticode.
O pacote é uma compilação de teste: confira a procedência e os avisos
do Windows antes de executá-lo. Os testes automatizados não instalaram
o mod no seu computador nem validaram uma chamada real no Discord.

O atualizador do Endcord está desativado nesta compilação para que o
cliente não troque o OraculoX por uma atualização de outro projeto.
A checagem de integridade do instalador continua ativa. Instalações
mais novas de uma versão oficial e assinada podem ser preservadas
pelo mecanismo de proteção contra downgrade do instalador.
