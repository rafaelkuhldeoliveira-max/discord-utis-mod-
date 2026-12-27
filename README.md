# Oraculo X

Ferramentas para personalizar a experiência no Discord. Este repositório reúne o instalador para Windows, componentes do painel, um bot auxiliar e pacotes de distribuição.

## Comece por aqui

A distribuição para Windows está em [`distribuicao/windows`](distribuicao/windows). Baixe o pacote, confira o SHA-256 com o arquivo `SHA256SUMS.txt` da mesma versão, extraia o ZIP e abra `OraculoX-Installer.exe`. O instalador permite instalar, reparar e desinstalar. O executável atual não tem assinatura Authenticode.

O script [`instalar-global.ps1`](instalar-global.ps1) também abre o instalador gráfico. Revise o script antes de executá-lo. No Discord, abra **Configurações → Oraculo X** para acessar o painel.

## Componentes

| Caminho | Função |
| --- | --- |
| `plugin/` | Recursos e interface do Oraculo X. |
| `discordutils-global/` | Base legada da interface e integração. O nome da pasta e algumas chaves internas permanecem por compatibilidade. |
| `discordutils-plus/` | Complemento legado de voz. A licença original está em [`LICENSE_ORIGINAL.txt`](discordutils-plus/LICENSE_ORIGINAL.txt). |
| `coleira-bot/` | Bot auxiliar com instruções e testes próprios. |
| `vencord-userplugin/` | Integração opcional com plataforma de terceiros. Não faz parte da instalação principal. |
| `test/` | Testes automatizados do projeto. |
| `distribuicao/windows/` | Pacotes publicados e respectivos hashes. |

## Versões disponíveis neste repositório

| Versão | Evidência no repositório | Observação |
| --- | --- | --- |
| 4.1.4 | `distribuicao/windows/4.1.4/` | Pacote fonte, hashes e instruções de voz. |
| 4.1.5 | `distribuicao/windows/4.1.5/` | Pacote Windows e hashes. |
| 4.1.6 | `distribuicao/windows/4.1.6/` | Pacote Windows e hashes. |
| 4.1.7 | `distribuicao/windows/4.1.7/` | Pacote Windows, hashes e manifesto. |

Há também um ZIP diretamente em `distribuicao/windows/`, sem número de versão no caminho. Confira o pacote e seus hashes antes de distribuí-lo. Esta tabela lista apenas as versões identificáveis na árvore atual; não equivale a um histórico completo de lançamentos.

## Desenvolvimento e verificação

O workflow [`oraculo-x-check.yml`](.github/workflows/oraculo-x-check.yml) executa verificações automatizadas. Os testes em `test/` e `coleira-bot/test/` cobrem partes específicas do comportamento. A execução automatizada não comprova o funcionamento no cliente Discord em uma chamada real.

## Inspirações e créditos

A interface e partes do instalador derivam de [DarkModeBR/DiscordUtils](https://github.com/DarkModeBR/DiscordUtils), sob licença MIT. O aviso de licença original deve acompanhar as partes derivadas. O recurso de voz teve como referência [mrcrossog/FakeMuteX](https://github.com/mrcrossog/FakeMuteX). A integração opcional em `vencord-userplugin/` se baseia em código atribuído a SaucyDuck no próprio diretório.

Oraculo X é o nome do produto mantido neste repositório. Nomes de APIs, caminhos legados e créditos de projetos externos identificam dependências ou origem do código.
