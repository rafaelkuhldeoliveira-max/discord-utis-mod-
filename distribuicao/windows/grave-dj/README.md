# OraculoX | Grave DJ para Windows

Painel independente para VoiceMeeter Standard x64. Não modifica o Discord, não instala drivers, não usa credenciais do Discord e não traz plugins de chamadas. O instalador preserva a validação da chave do OraculoX e do ID numérico já vinculado. Não remove instalações antigas do Mod.

Com o VoiceMeeter Standard aberto, encaminhe o Spotify para a entrada virtual e ajuste o volume dos fones antes de testar. **Aplicar Grave DJ** ajusta os três pontos de EQ do canal virtual e deixa o fader em no máximo −14,5 dB para reservar margem. Todos os apps no mesmo canal virtual recebem o ajuste. O painel não mexe no microfone nem no roteamento A1/B1. **Restaurar ajustes** fica disponível na mesma sessão do painel. As mudanças são aplicadas ao mixer ativo; não são salvas como preset de inicialização por este painel.

O modo `-VerificarPacote` do instalador confere SHA-256 e executa testes isolados sem instalar. Não é teste de chamada nem de áudio ao vivo. O executável pode ser auditado a partir de `Program.cs` e recompilado com o compilador x64 do .NET Framework, usando as referências `System.Drawing.dll` e `System.Windows.Forms.dll`.
