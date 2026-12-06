# Oráculo X Mobile — iPhone

Preview 0.1.0 baseado no Endcord Mobile, revisão ab2302f2ea504768f6a5dd499c0ced49d802f67a. A distribuição Windows 4.1.7 permanece na branch main e não é modificada.

## Escopo deste preview

- Catálogo nativo mobile de 362 plugins; preservados os controles de ativação e o modo de recuperação da base.
- Logo reaproveitado da fonte Oráculo X Windows, com novo tema preto e vermelho selecionável em Temas.
- Painel Geral com informações da versão mobile e uma página nativa separada de Missões e Orbs, com leitura do estado local disponível e links oficiais do Discord.
- Bundle JavaScript compilado e assinado por ECDSA P-256, loader iOS arm64 com verificação obrigatória da assinatura.
- Testes do bundle e do loader no simulador Hermes 98/99 usando os próprios arquivos de bytecode gerados e assinados pela compilação antes de publicar em distribuicao/ios/0.1.0-preview/<run-id>.
- Código-fonte correspondente e licenças originais incluídos no pacote de publicação.

## Limitações

Esta versão não é um IPA instalável. O aplicativo Discord não é redistribuído pelo pipeline. Para empacotar um IPA, é necessário fornecer uma cópia compatível do aplicativo e assiná-la com uma identidade Apple apropriada. O Endcord Mobile documenta iOS 16+ e Discord 332+.

A chave de assinatura do bundle deste preview é exclusiva da compilação. Uma distribuição estável requer uma chave de release persistente protegida e uma estratégia de atualização. A chave privada não é publicada.

A integração de licenças do Oráculo X para iOS, as funcionalidades exclusivas de Windows e o teste de cada plugin em um iPhone físico ainda não foram concluídos. Os plugins de desktop não são copiados como se fossem plugins React Native. O executor Windows do repositório Missoes-Orbs-OraculoX1 permanece independente; a integração iOS não simula progresso nem captura credenciais.

## Compilação

O workflow .github/workflows/oraculox-ios.yml usa a revisão fixa acima e o overlay ios-mobile/prepare.py. Ele publica os arquivos de preview somente se os jobs de bundle, loader nativo e simulador terminarem com sucesso.

Base e documentação: https://github.com/Endcord/endcord-mobile/tree/next

## Instalação via GBox

Veja [o guia e o empacotador](ios-mobile/GBOX.md). A preparação de um IPA exige uma base autorizada; a assinatura é realizada no GBox com certificado válido.
