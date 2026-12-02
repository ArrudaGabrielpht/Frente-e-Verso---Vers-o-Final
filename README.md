# 📚 Frente & Verso — Clube de Leitura

O **Frente & Verso** é um site desenvolvido como Projeto Integrador do curso Técnico em Desenvolvimento de Sistemas do SENAI.

O objetivo é criar um espaço onde os usuários possam conhecer livros, participar de votações, entrar em grupos de leitura e compartilhar suas opiniões.

## 🛠️ Tecnologias utilizadas

- HTML
- CSS
- JavaScript
- Node.js
- Express
- MongoDB Atlas

## ⚙️ Como executar o projeto

### 1. Instalar os programas necessários

- [Node.js](https://nodejs.org/)
- Visual Studio Code

Também é necessário ter o banco de dados configurado no MongoDB Atlas.

### 2. Abrir o projeto

Abra a pasta do projeto no Visual Studio Code.

### 3. Instalar as dependências

No terminal do VS Code, execute:

```bash
npm install
```

### 4. Configurar o banco de dados

Verifique se existe um arquivo `.env` na pasta principal do projeto.

Ele deve conter:

```env
MONGO_URI=sua_string_de_conexao
SESSION_SECRET=sua_chave_secreta
```

**Importante:** não compartilhe esse arquivo nem envie suas senhas para o GitHub.

### 5. Iniciar o servidor

No terminal, execute:

```bash
node index.js
```

Se estiver tudo certo, aparecerão mensagens indicando que o MongoDB foi conectado e que o servidor está funcionando na porta 3000.

### 6. Abrir o site

Com o servidor ligado, acesse:

**http://localhost:3000/index.html**

Não utilize o Live Server para abrir o projeto, pois o próprio Node.js disponibiliza as páginas do site.

---

## 🧪 Testes para a apresentação

Durante a apresentação, podemos utilizar o livro abaixo para demonstrar as funcionalidades do sistema.

### Livro utilizado nos testes

- **Título:** Todas as flores que não te enviei
- **Autor:** Felipe Rocha
- **Editora:** Astral Cultural
- **Ano:** 2018
- **Páginas:** 192
- **ISBN:** 9788582468203
- **Sinopse:** Livro de poemas que aborda sentimentos, emoções escondidas, amor e reflexões sobre situações do cotidiano.

### Roteiro de testes

**1. Cadastro e login**
- Criar uma conta de usuário.
- Sair da conta.
- Entrar novamente com os dados cadastrados.

**2. Cadastro de livro**
- Entrar com uma conta de administrador.
- Cadastrar o livro *Todas as flores que não te enviei*.
- Conferir se ele aparece no catálogo.

**3. Edição e exclusão**
- Editar alguma informação do livro.
- Conferir se a alteração foi salva.
- Testar a exclusão de um livro de teste.

**4. Avaliações**
- Entrar com uma conta de usuário.
- Dar uma nota de 1 a 5 para o livro.
- Escrever um comentário.
- Conferir se a avaliação aparece no catálogo.

**5. Votações**
- Criar uma votação com pelo menos dois livros.
- Entrar com uma conta de usuário.
- Escolher um livro e registrar o voto.
- Conferir se o voto foi contabilizado.

**6. Grupos de leitura**
- Criar um grupo de leitura.
- Visualizar o grupo na página.
- Entrar no grupo com uma conta de usuário.

**7. Conferência final**
- Atualizar a página.
- Conferir se os dados continuam salvos.
- Verificar se as funcionalidades continuam funcionando.

---

## 📖 Funcionalidades do projeto

- Cadastro e login de usuários.
- Catálogo de livros.
- Cadastro, edição e exclusão de livros pelo administrador.
- Avaliação dos livros.
- Criação e participação em votações.
- Criação e participação em grupos de leitura.

## 🗄️ Banco de dados

O projeto utiliza o MongoDB Atlas para armazenar as informações.

O banco de dados utilizado é `FrenteeVerso`.

## 👨‍💻 Projeto

Desenvolvido como atividade do Projeto Integrador do curso Técnico em Desenvolvimento de Sistemas — SENAI.