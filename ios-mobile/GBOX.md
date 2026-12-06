# Instalação do Oráculo X no iPhone via GBox

O preview 47598531301 passou nos testes Hermes 98/99 e inclui o loader ARM64, 362 plugins da base Endcord Mobile e painel de Orbs somente para consulta.

## Preparar o IPA

O repositório não inclui o aplicativo proprietário Discord. O empacotamento exige uma base Discord 332+ compatível, já não criptografada e autorizada para modificação. Não há remoção de DRM, assinatura falsa ou certificados de terceiros no projeto.

- Para uso local em macOS: execute `bash ios-mobile/package-gbox.sh /caminho/base.ipa SHA256_DA_BASE /caminho/OraculoX.ipa`.
- Para empacotar no GitHub Actions sem computador próprio, configure o segredo `ORACULOX_IOS_BASE_IPA_URL` com a URL HTTPS da base autorizada. Execute **OraculoX - preparar IPA GBox** na branch oraculox-ios, informe o SHA-256 e confirme a autorização para disponibilizar o resultado como artefato. A saída não é enviada à branch pública; os artefatos de Actions podem ser acessíveis a usuários com acesso ao repositório. Não use este fluxo para uma base sem autorização de redistribuição.

O script verifica os hashes do preview e da base, recusa arquivo criptografado ou já modificado, empacota o módulo validado e inspeciona o resultado. Ele não assina o IPA. O teste real com GBox continua pendente.

## Instalar

1. Acesse https://gbox.run/ no Safari.
2. Instale o GBox pelo método oferecido que você esteja autorizado a usar.
3. Importe o IPA preparado. Use um certificado e perfil de provisionamento válidos e autorizados para seu aparelho.
4. Assine e instale. Siga as instruções do iOS para modo de desenvolvedor ou confiança, quando aplicáveis.
5. No Oráculo X, verifique Plugins, Temas e Missões e Orbs.

O GBox não elimina a exigência de assinatura Apple. O site oferece opção gratuita, mas disponibilidade, compatibilidade e validade de certificados não são garantidas. Não compre certificado se quiser evitar gastos; SideStore/AltStore com conta Apple gratuita continuam alternativas.

A integração de licenças, o teste em iPhone físico e o compartilhamento de tela com extensões provisionadas ainda não foram validados. A compilação Windows não é alterada.
