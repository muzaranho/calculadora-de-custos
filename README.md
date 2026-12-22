# Calculadora de Custos

Ferramenta para confeitaria que calcula quanto custa cada receita, quanto sobra por unidade e quanto dá para faturar.

![Resumo financeiro de uma receita](docs/preview.jpg)

## Funcionalidades

- Custo por ingrediente, comparando o que foi comprado com o que foi usado
- Conversão entre quilo, grama, litro, mililitro, xícara, colher e unidade
- Resumo com custo total, custo por unidade e lucro
- Aviso quando o preço de venda não cobre o custo
- Simulador de vendas com faturamento, custo e lucro por período
- Gráficos de distribuição de custos e de cenários
- Receitas salvas no próprio navegador, sem cadastro

## Tecnologias

HTML, Tailwind CSS, JavaScript, Chart.js e `localStorage`.

## Como rodar

```bash
git clone https://github.com/muzaranho/calculadora-de-custos.git
cd calculadora-de-custos
python -m http.server 8000
```

Depois, abra `http://localhost:8000`.

## Autor

**Gabriel Muzaranho**, desenvolvedor full stack. [Portfólio](https://muzaranho.github.io/) | [LinkedIn](https://www.linkedin.com/in/muzaranho/)
