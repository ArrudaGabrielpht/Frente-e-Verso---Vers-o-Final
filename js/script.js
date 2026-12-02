let usuarioAtual = null;

// Envia e recebe informações do servidor
async function requisicao(url, metodo = 'GET', dados = null) {
    const opcoes = { method: metodo, headers: {} };

    if (dados) {
        opcoes.headers['Content-Type'] = 'application/json';
        opcoes.body = JSON.stringify(dados);
    }

    const resposta = await fetch(url, opcoes);
    const resultado = await resposta.json().catch(() => ({}));

    if (!resposta.ok) {
        throw new Error(resultado.erro || resultado.mensagem || 'Erro na operação.');
    }

    return resultado;
}

// Busca elementos pelo ID
function campo(id) {
    return document.getElementById(id);
}

// Protege os textos antes de colocar na página
function proteger(texto) {
    return String(texto || '').replace(/[&<>"']/g, letra => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;',
        '"': '&quot;', "'": '&#039;'
    }[letra]));
}

// USUÁRIO E LOGIN

async function verificarUsuario() {
    try {
        const dados = await requisicao('/me');
        usuarioAtual = dados.usuario || dados;
    } catch {
        usuarioAtual = null;
    }

    atualizarInterface();
}

// Atualiza a página de acordo com o usuário
function atualizarInterface() {
    const admin = usuarioAtual && usuarioAtual.tipo === 'admin';

    if (campo('cadastro')) campo('cadastro').hidden = !admin;
    if (campo('link-cadastro')) campo('link-cadastro').hidden = !!usuarioAtual;
    if (campo('area-usuario')) campo('area-usuario').hidden = !usuarioAtual;
    if (campo('area-criar-votacao')) campo('area-criar-votacao').hidden = !admin;

    if (campo('mensagem-usuario')) {
        campo('mensagem-usuario').textContent = usuarioAtual
            ? `Olá, ${usuarioAtual.nome}!`
            : '';
    }
}

// Faz o login
if (campo('form-login')) {
    campo('form-login').addEventListener('submit', async evento => {
        evento.preventDefault();

        try {
            await requisicao('/login', 'POST', {
                email: campo('email-login').value,
                senha: campo('senha-login').value
            });
            window.location.href = 'index.html';
        } catch (erro) {
            alert(erro.message);
        }
    });
}

// Cadastra uma nova conta
if (campo('form-usuario')) {
    campo('form-usuario').addEventListener('submit', async evento => {
        evento.preventDefault();

        try {
            await requisicao('/cadastro', 'POST', {
                nome: campo('nome-usuario').value,
                email: campo('email-usuario').value,
                senha: campo('senha-usuario').value
            });
            alert('Cadastro realizado! Faça seu login.');
            campo('form-usuario').reset();
        } catch (erro) {
            alert(erro.message);
        }
    });
}

// Troca entre login e cadastro
if (campo('aba-login')) {
    campo('aba-login').onclick = () => {
        campo('area-login').hidden = false;
        campo('area-cadastro').hidden = true;
    };
}

if (campo('aba-cadastro')) {
    campo('aba-cadastro').onclick = () => {
        campo('area-login').hidden = true;
        campo('area-cadastro').hidden = false;
    };
}

// Sai da conta
if (campo('botao-sair')) {
    campo('botao-sair').onclick = async () => {
        try {
            await requisicao('/logout', 'POST');
            usuarioAtual = null;
            atualizarInterface();
            listarLivros();
            listarVotacoes();
        } catch (erro) {
            alert(erro.message);
        }
    };
}

// LIVROS

// Busca os livros e mostra no catálogo
async function listarLivros() {
    const lista = campo('lista-livros');
    if (!lista) return;

    try {
        const livros = await requisicao('/livros');
        lista.innerHTML = '';

        if (campo('total-livros')) {
            campo('total-livros').textContent = livros.length;
        }

        livros.forEach(livro => {
            const card = document.createElement('article');
            card.className = 'livro';

            card.innerHTML = `
                ${livro.capa
                    ? `<img src="${proteger(livro.capa)}" alt="Capa do livro">`
                    : '<p>Sem capa</p>'}
                <h3>${proteger(livro.titulo)}</h3>
                <p><strong>Autor:</strong> ${proteger(livro.autor)}</p>
                <p>${proteger(livro.sinopse)}</p>

                ${usuarioAtual?.tipo === 'admin' ? `
                    <button data-editar="${livro._id}">Editar</button>
                    <button data-excluir="${livro._id}">Excluir</button>
                ` : ''}

                <div class="avaliacoes">
                    <h4>Avaliações</h4>
                    <p class="media"></p>
                    <div class="comentarios"></div>

                    ${usuarioAtual ? `
                        <form class="form-avaliacao" data-id="${livro._id}">
                            <label>Nota de 1 a 5</label>
                            <input type="number" name="nota" min="1" max="5" required>
                            <label>Comentário</label>
                            <textarea name="comentario" required></textarea>
                            <button>Enviar avaliação</button>
                        </form>
                    ` : '<p>Entre na sua conta para avaliar.</p>'}
                </div>
            `;

            lista.appendChild(card);
            carregarAvaliacoes(livro._id, card);
        });

        preencherOpcoesLivros(livros);
    } catch (erro) {
        lista.innerHTML = '<p>Não foi possível carregar os livros.</p>';
        console.log(erro);
    }
}

// Preenche o formulário para editar um livro
function preencherLivro(livro) {
    campo('livro-id').value = livro._id;
    campo('titulo').value = livro.titulo;
    campo('autor').value = livro.autor;
    campo('capa').value = livro.capa || '';
    campo('sinopse').value = livro.sinopse || '';
    campo('cadastro').scrollIntoView({ behavior: 'smooth' });
}

// Busca um livro para editar
async function editarLivro(id) {
    try {
        const livro = await requisicao(`/livros/${id}`);
        preencherLivro(livro);
    } catch (erro) {
        alert(erro.message);
    }
}

// Exclui um livro
async function excluirLivro(id) {
    if (!confirm('Deseja excluir este livro?')) return;

    try {
        await requisicao(`/livros/${id}`, 'DELETE');
        listarLivros();
    } catch (erro) {
        alert(erro.message);
    }
}

// Cadastra ou atualiza um livro
if (campo('form-livro')) {
    campo('form-livro').addEventListener('submit', async evento => {
        evento.preventDefault();

        const id = campo('livro-id').value;
        const livro = {
            titulo: campo('titulo').value,
            autor: campo('autor').value,
            capa: campo('capa').value,
            sinopse: campo('sinopse').value
        };

        try {
            await requisicao(id ? `/livros/${id}` : '/livros',
                id ? 'PUT' : 'POST', livro);

            alert('Livro salvo com sucesso!');
            campo('form-livro').reset();
            campo('livro-id').value = '';
            listarLivros();
        } catch (erro) {
            alert(erro.message);
        }
    });
}

// AVALIAÇÕES

// Busca as avaliações dos livros
async function carregarAvaliacoes(id, card) {
    try {
        const resultado = await requisicao(`/livros/${id}/feedbacks`);
        const media = card.querySelector('.media');
        const comentarios = card.querySelector('.comentarios');
        const avaliacoes = resultado.avaliacoes || [];

        if (avaliacoes.length === 0) {
            media.textContent = 'Ainda não há avaliações.';
            return;
        }

        const soma = avaliacoes.reduce((total, item) => total + Number(item.nota), 0);
        media.textContent = `Média: ${(soma / avaliacoes.length).toFixed(1)} ⭐`;

        comentarios.innerHTML = avaliacoes.map(item => `
            <div class="avaliacao">
                <strong>${proteger(item.usuarioNome || item.nome || item.nomeUsuario || 'Leitor')}</strong>
                <p>${'⭐'.repeat(Number(item.nota))}</p>
                <p>${proteger(item.comentario)}</p>
            </div>
        `).join('');
    } catch (erro) {
        console.log(erro);
    }
}

// Envia uma avaliação
document.addEventListener('submit', async evento => {
    const formulario = evento.target;
    if (!formulario.matches('.form-avaliacao')) return;

    evento.preventDefault();

    try {
        await requisicao(`/livros/${formulario.dataset.id}/feedbacks`, 'POST', {
            nota: Number(formulario.querySelector('[name="nota"]').value),
            comentario: formulario.querySelector('[name="comentario"]').value
        });
        alert('Avaliação enviada!');
        listarLivros();
    } catch (erro) {
        alert(erro.message);
    }
});

// VOTAÇÕES

// Mostra os livros disponíveis para votação
function preencherOpcoesLivros(livros) {
    const area = campo('opcoes-livros-votacao');
    if (!area) return;

    area.innerHTML = livros.map(livro => `
        <label>
            <input type="checkbox" name="livros-votacao" value="${livro._id}">
            ${proteger(livro.titulo)}
        </label>
    `).join('');
}

// Cria uma votação
if (campo('form-votacao')) {
    campo('form-votacao').addEventListener('submit', async evento => {
        evento.preventDefault();

        const selecionados = document.querySelectorAll(
            'input[name="livros-votacao"]:checked'
        );
        const livros = Array.from(selecionados).map(item => item.value);

        if (livros.length < 2) {
            alert('Selecione pelo menos dois livros.');
            return;
        }

        try {
            await requisicao('/votacoes', 'POST', {
                titulo: campo('titulo-votacao').value,
                livros
            });
            alert('Votação criada!');
            campo('form-votacao').reset();
            listarVotacoes();
        } catch (erro) {
            alert(erro.message);
        }
    });
}

// Mostra as votações e os votos
async function listarVotacoes() {
    const lista = campo('lista-votacoes');
    if (!lista) return;

    try {
        const votacoes = await requisicao('/votacoes');

        lista.innerHTML = votacoes.map(votacao => `
            <article class="card-votacao">
                <h3>${proteger(votacao.titulo)}</h3>
                <p>${votacao.status === 'encerrada' ? 'Encerrada' : 'Aberta'}</p>

                ${(votacao.livros || []).map(livro => `
                    <div class="opcao-votacao">
                        <p>${proteger(livro.titulo)} - ${livro.quantidadeVotos || 0} votos</p>
                        ${votacao.status !== 'encerrada' && usuarioAtual && !votacao.meuVoto
                            ? `<button data-votar="${votacao._id}" data-livro="${livro.livroId}">Votar</button>`
                            : ''}
                    </div>
                `).join('')}

                ${votacao.meuVoto ? '<p>Você já votou.</p>' : ''}
                ${usuarioAtual?.tipo === 'admin' && votacao.status !== 'encerrada'
                    ? `<button data-encerrar="${votacao._id}">Encerrar votação</button>`
                    : ''}
            </article>
        `).join('');
    } catch (erro) {
        lista.innerHTML = '<p>Não foi possível carregar as votações.</p>';
        console.log(erro);
    }
}

// Registra o voto
async function votar(votacaoId, livroId) {
    try {
        await requisicao(`/votacoes/${votacaoId}/votar`, 'POST', { livroId });
        alert('Voto registrado!');
        listarVotacoes();
    } catch (erro) {
        alert(erro.message);
    }
}

// Encerra uma votação
async function encerrarVotacao(id) {
    if (!confirm('Deseja encerrar esta votação?')) return;

    try {
        await requisicao(`/votacoes/${id}/encerrar`, 'PUT');
        listarVotacoes();
    } catch (erro) {
        alert(erro.message);
    }
}

// BOTÕES

document.addEventListener('click', evento => {
    const botao = evento.target.closest('button');
    if (!botao) return;

    if (botao.dataset.editar) editarLivro(botao.dataset.editar);
    if (botao.dataset.excluir) excluirLivro(botao.dataset.excluir);
    if (botao.dataset.votar) votar(botao.dataset.votar, botao.dataset.livro);
    if (botao.dataset.encerrar) encerrarVotacao(botao.dataset.encerrar);
});

// INÍCIO DO SITE

async function iniciarPagina() {
    await verificarUsuario();
    listarLivros();
    listarVotacoes();
}

iniciarPagina();