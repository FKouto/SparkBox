# ⚡ Spark Box

![Spark Box Interface](https://raw.githubusercontent.com/shadcn-ui/ui/main/apps/www/public/og.jpg) <!-- Você pode substituir essa imagem depois por um print real do seu sistema -->

O **Spark Box** é uma interface web premium, altamente cinematográfica e imersiva (inspirada em plataformas como Apple TV e Infuse) para o gerenciamento e visualização de mídias através da API do **TorBox**. O sistema enriquece automaticamente as suas mídias buscando metadados completos (Pôsteres, Fundos, Elenco e Sinopses) em português utilizando a API do **TMDB (The Movie Database)**.

## ✨ Recursos

- 🎬 **Interface Imersiva (Cinematic UI):** Layout de ponta, tela cheia com backdrops dinâmicos e navegação fluida em grid.
- 📺 **Séries e Filmes:** Separação automática entre Filmes e Séries.
- 🍿 **Seletor de Episódios:** Para séries, a interface exibe as temporadas, miniaturas de cada episódio e sinopses dinâmicas.
- 👥 **Elenco e Avaliações:** Integração completa para exibir a nota da mídia e o elenco principal (com fotos).
- 🚀 **Integração de Players Externos:** Permite abrir seus links de streaming diretamente em players nativos (como PotPlayer no Windows, IINA no Mac, Infuse, VLC Mobile, MX Player, etc.) através de URI Schemes customizados.
- 📦 **Gerenciamento do TorBox:** Interface amigável para visualizar sua fila de downloads do TorBox, espaço de armazenamento, e gerenciar arquivos.
- 📱 **Totalmente Responsivo:** Desenvolvido para funcionar perfeitamente em telas grandes (Smart TVs / Desktop) e em celulares.

## 🛠️ Tecnologias Utilizadas

- **[Next.js 14](https://nextjs.org/)** (App Router & Server Actions)
- **[React 18](https://react.dev/)**
- **[Tailwind CSS](https://tailwindcss.com/)** (Estilização e Animações)
- **[shadcn/ui](https://ui.shadcn.com/)** (Componentes Acessíveis e Radix UI)
- **[TypeScript](https://www.typescriptlang.org/)**
- Integrações: **TorBox API** e **TMDB API v3**

## 🚀 Como Executar Localmente

### Pré-requisitos
- Node.js (versão 18.17 ou superior)
- NPM, Yarn, pnpm ou bun

### Passos de Instalação

1. Clone este repositório:
```bash
git clone https://github.com/SEU-USUARIO/spark-box.git
cd spark-box
```

2. Instale as dependências:
```bash
npm install
```

3. Inicie o servidor de desenvolvimento:
```bash
npm run dev
```

4. Abra `http://localhost:3000` no seu navegador.
5. Faça o login utilizando sua **API Key do TorBox**.
6. Vá até a aba "Personalização" e insira a sua **API Key do TMDB** para ativar a busca de capas e dados dos filmes.

## ⚖️ Licença

Este projeto é distribuído sob a licença **MIT**. Você é livre para usá-lo, modificá-lo e distribuí-lo. Veja o arquivo `LICENSE` para mais detalhes.

---

**Aviso Legal (Disclaimer):** O Spark Box é apenas uma interface gráfica para gerenciar arquivos em nuvem através de APIs públicas e de terceiros. Este projeto foi criado inteiramente com propósitos educacionais e de estudo de design de interfaces. O código fonte **não** hospeda, não provém e não distribui nenhum tipo de conteúdo protegido por direitos autorais. O uso da ferramenta é de total responsabilidade do usuário.
