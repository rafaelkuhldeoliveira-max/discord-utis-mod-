# OraculoX PC para Windows

Para instalar ou atualizar, baixe o ZIP, extraia os arquivos e abra **OraculoX-Installer.exe**. [Baixar para Windows](https://raw.githubusercontent.com/rafaelkuhldeoliveira-max/discord-utis-mod-/3d39b1a4b80de58c3df0f07d390cad632a7baa4e/distribuicao/windows/OraculoX-Windows.zip)

Deixe marcada a opção **Abrir o Discord automaticamente ao terminar**. Nas próximas vezes, use o atalho habitual do Discord. Em **Configurações → OraculoX → Voz**, ligue o teste do microfone para experimentar os efeitos locais de voz e o grave de DJ.

No instalador, escolha o cliente e clique em **Instalar OraculoX** para instalar o painel junto com o Endcord. No menu de mensagens diretas, **Oraculo Orbs** fica abaixo de **Missões**. O atalho **OraculoX**, logo em seguida, abre as abas **Painel**, **Missões**, **Amigos**, **Servidores**, **Otimizações** e **Diversos**. Em **Oraculo Orbs**, você pode ver suas missões. Consulte o saldo, o prazo e o progresso informado pelo Discord. Use **Abrir central de missões** para participar e coletar recompensas. Em **Extensões**, pesquise pelo nome em português ou pelo identificador original.

Se preferir usar o PowerShell, execute o comando abaixo para abrir o instalador.

```powershell
irm https://raw.githubusercontent.com/rafaelkuhldeoliveira-max/discord-utis-mod-/main/instalar-global.ps1 | iex
```

O script confere o SHA-256 do pacote e do executável antes de abrir a janela **Instalador OraculoX**. Use a janela para escolher a instalação do Discord e confirmar a operação. O instalador também oferece reparo e desinstalação. A compilação atual não tem assinatura Authenticode.

[Script do PowerShell](instalar-global.ps1) · [Pacote para Windows e hashes](https://github.com/rafaelkuhldeoliveira-max/discord-utis-mod-/tree/3d39b1a4b80de58c3df0f07d390cad632a7baa4e/distribuicao/windows) · [Fontes da versão de PC](https://github.com/rafaelkuhldeoliveira-max/discord-utis-mod-/tree/ae8857c8d5e200b7211b7ae591bc43117bb5d415/endcord-pc)

## DiscordUtils Mod (projeto anterior)

As seções abaixo documentam o complemento anterior, preservado nas pastas `discordutils-global` e `discordutils-plus`.

**Tema:** preto + vermelho carmesim. O instalador passou a usar o renderer GLOBAL do Oraculo X; preserva a aba **Missoes**, o acompanhamento de **Orbs** e as demais funcoes do arquivo `discordutils-global/renderer.js`, sem instalar um segundo interceptor de voz.

## Missões e Orbs — visual Oráculo X

- A aba **Missões** e o contador de **Orbs** permanecem no renderer global.
- Cartões de missões, filtros, recompensa, botões, notificações, executor flutuante e barras de progresso usam vermelho carmesim e preto, em vez dos antigos acentos azul/roxo.
- O progresso mostra **tempo realizado / duração da tarefa / restante estimado** usando os segundos reportados pela missão; o indicador não é um cronômetro independente nem garante a conclusão em determinada hora.
- O tema altera somente **apresentação e formatação do progresso**. Não reduz o tempo exigido nem modifica as rotas de execução ou resgate do Discord.
- Testes de formato, limites, barra de progresso, cores, sintaxe e hashes do instalador constam do workflow do GitHub. Nenhum teste automatizado substitui validação com conta real.

## Voz — alteracoes sem reiniciar

- **Fake Mute**: botao pequeno, atalho **F6**, envia `self_mute=true` e preserva o microfone local.
- **Fake Voice**: botao maior, atalho **F7**, envia `self_mute=true` e `self_deaf=true`, preservando o audio local.
- Abra **Oraculo X > Mod** para ligar/desligar os dois interruptores. Os botoes extras na barra de voz tambem alternam imediatamente. **Nao existe aviso de reinicio por clique.**
- As preferencias de voz ficam salvas nas configuracoes locais. Fora de uma chamada o estado fica preparado e pode depender da proxima conexao/reconexao.
- O mecanismo tenta o WebSocket ou o modulo Gateway interno; o Discord pode alterar essas interfaces a qualquer momento. O painel informa envios nao confirmados. **A exibição para outras pessoas nao foi comprovada em chamada real.** Confirme numa chamada de teste com outra conta.

## Coleira — escolha manualmente os dois IDs

Abra **Oraculo X > Coleira** e informe:

- **1. ID de quem sera acompanhado**: a conta do participante que vai se mover.
- **2. ID de quem ele vai seguir**: a conta do lider cujas trocas de canal serao acompanhadas.

Clique **Salvar vinculo dos dois IDs**, depois **Ligar**. O bot exige os dois IDs diferentes, no mesmo servidor, e salva a configuracao localmente. Alterar os IDs desliga a Coleira e remove autorizacoes antigas.

**O participante do primeiro ID deve consentir no Discord com `/seguir`, na mesma chamada do lider.** Para cancelar basta usar `/parar`, sair ou mudar de canal manualmente. Ninguem sera puxado de volta a contragosto.

O painel nao pede token nem chave. Para rodar o **bot oficial** em segundo plano na sua propria maquina, configure `coleira-bot/.env` com `DISCORD_BOT_TOKEN` (token do **bot**, nunca o seu pessoal), `DISCORD_GUILD_ID` e `DISCORD_OWNER_ID` (conta administradora do painel, separada dos dois IDs escolhidos). Veja o [guia da Coleira](coleira-bot/README.md).

O repositório inclui um plugin Vencord **opcional, separado**, em [vencord-userplugin/oraculoXFakeVoice](vencord-userplugin/). Depois de compilado e ativado, alternar `fakeMute` e `fakeDeafen` nele nao exige reinicio, mas ativar pela primeira vez um plugin Vencord com patch pode exigir.

## Advertencias e testes

As mudancas sao experimentais. Alteracoes no Gateway do Discord podem impedir a funcionalidade. Nao foram realizados testes no cliente Discord real nesta sessao. O bot de Coleira usa as permissoes do bot oficial e acompanha apenas pessoas autorizadas.

Uma verificacao automatica de sintaxe e regras de consentimento esta descrita em [GitHub Actions](.github/workflows/oraculo-x-check.yml). Se GitHub Actions nao estiver habilitado, os testes ainda nao terao sido executados.

- Base de instalador: [DarkModeBR/DiscordUtils](https://github.com/DarkModeBR/DiscordUtils), licenca MIT.
- Referencia de Fake Mute: [mrcrossog/FakeMuteX](https://github.com/mrcrossog/FakeMuteX).
- Inspiracao para Coleira: [byoulis/discord-coleira](https://github.com/byoulis/discord-coleira), adaptado com bot oficial e consentimento.
