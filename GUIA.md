# Uma decisão de risco com duas respostas possíveis

[**Abrir a plataforma em português**](https://efadder.github.io/cyber-risk-intelligence/#pt) · [Código do modelo](docs/model.js) · [Casos de teste](tests/decision.test.js)

Imagine que a diretoria de operações precisa decidir se encaminha para aceite um conjunto de controles de R$ 121 mil por ano. O orçamento é de R$ 140 mil. A tolerância admite até 5% de chance de perder mais de R$ 750 mil no ano.

Os três eventos possíveis são uma indisponibilidade no Azure, um pagamento indevido por conflito de funções e uma exposição de dados por IA. A empresa e todas as estimativas são fictícias.

## Faça a revisão em etapas

1. **Visão geral.** O plano prevê 3,67% de chance de exceder o limite de perda. As evidências sustentam 19,13%. A restauração levou cinco horas para uma meta de quatro. O teste de isolamento tem 42 dias e a política exige no máximo 30.
2. **Editar premissas.** Mude apenas a recuperação observada para três horas. Aplique. A chance cai para 6,07%. A carteira escolhida continua pendente, mas já existe uma alternativa elegível.
3. **Simular novas evidências.** O botão fixa o tempo observado em três horas e a idade da evidência de isolamento em sete dias. Com as demais premissas iniciais, o resultado cai para 3,67%. O diretor ainda precisa decidir se aceita a exposição.
4. **Carteiras.** Compare as alternativas elegíveis. A mais econômica custa R$ 236.668 por ano, somando R$ 121 mil de controles e R$ 115.668 de perda esperada. Na segunda, a contenção de incidentes substitui o isolamento de dados. O custo anual total sobe R$ 20.282 e a chance de ultrapassar o limite cai para 2,38%.
5. **Controles e evidências.** Mantendo a primeira carteira, aumente para 40% a chance de um ano adverso. Aplique. O resultado volta a ultrapassar o limite, mesmo com evidência atualizada.
6. **Exportar JSON.** Guarde a decisão calculada. Depois de reiniciar, use Reproduzir para recarregá-la. Alterar o valor do resultado sem alterar os dados de entrada deve provocar uma rejeição. O arquivo comprova a coerência do cálculo, não a autoria.

## Como ler os números

A curva mostra a chance de ultrapassar cada valor no eixo horizontal. As perdas são simuladas por uma distribuição discreta. O modelo calcula todas as combinações possíveis de eventos dentro de um ano normal e de um ano adverso. Isso cria dependência entre os eventos sem usar números aleatórios.

- A perda anual esperada é a média das perdas ponderada pelas probabilidades.
- O ES 95% é a média dos 5% piores anos, incluindo apenas a fração necessária do resultado na fronteira.
- O custo anual total soma perda esperada e custo dos controles. A chance de exceder o limite considera somente perdas.
- Um controle sem evidência elegível continua gerando custo. O benefício só entra na estimativa ajustada quando o teste atende aos critérios definidos. O teste por si só não mede o tamanho desse benefício.

Os percentuais de eficácia são premissas editáveis por um fator comum. Um fator de 50% reduz um efeito previsto de 70% para 35%. O laboratório usa valores inteiros nas entradas. Para alterar as taxas estruturais por cenário, crie uma versão própria do modelo, documente a origem e ajuste o verificador independente.

## Execução local

Baixe o repositório e abra `docs/index.html` em um navegador moderno. Se preferir o terminal, execute na raiz com Node.js 20+ e Python 3.10+. Não precisa instalar pacotes.

```sh
node --test tests/decision.test.js tests/ui.test.js
node cli.js run examples/recovery.json > revisao.json
node cli.js verify revisao.json
python3 tests/oracle.py
```

O verificador em Python recalcula as duas projeções para cada uma das 32 carteiras em quatro cenários. Ele usa frações e uma fórmula alternativa para o ES. Não use informações corporativas reais. Nenhuma operação no Azure é executada.
