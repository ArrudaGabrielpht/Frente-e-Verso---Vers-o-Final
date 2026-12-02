require('dotenv').config();

const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');
const bcrypt = require('bcryptjs');
const session = require('express-session');

const app = express();

app.use(express.json());
app.use(express.static(__dirname));

app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'strict', secure: false, maxAge: 3600000 }
}));

if (!process.env.MONGO_URI || !process.env.SESSION_SECRET) {
    console.log('Confira o arquivo .env');
    process.exit(1);
}

const client = new MongoClient(process.env.MONGO_URI);
const banco = client.db('FrenteeVerso');

const livros = banco.collection('livros');
const usuarios = banco.collection('usuarios');
const feedbacks = banco.collection('feedbacks');
const votacoes = banco.collection('votacoes');

// Verifica se o usuário está conectado
function verificarLogin(req, res, next) {
    if (!req.session.usuario) {
        return res.status(401).json({ mensagem: 'Faça login.' });
    }
    next();
}

// Verifica se o usuário é administrador
function verificarAdmin(req, res, next) {
    if (!req.session.usuario || req.session.usuario.tipo !== 'admin') {
        return res.status(403).json({ mensagem: 'Acesso negado.' });
    }
    next();
}

// CADASTRO E LOGIN

app.post('/cadastro', async (req, res) => {
    try {
        const { nome, email, senha } = req.body;

        if (!nome || !email || !senha || senha.length < 8) {
            return res.status(400).json({ mensagem: 'Preencha os campos e use uma senha de pelo menos 8 caracteres.' });
        }

        const emailFinal = email.toLowerCase().trim();

        if (await usuarios.findOne({ email: emailFinal })) {
            return res.status(409).json({ mensagem: 'E-mail já cadastrado.' });
        }

        await usuarios.insertOne({
            nome: nome.trim(),
            email: emailFinal,
            senha: await bcrypt.hash(senha, 10),
            tipo: 'usuario'
        });

        res.status(201).json({ mensagem: 'Cadastro realizado!' });
    } catch (erro) {
        res.status(500).json({ mensagem: 'Erro no cadastro.' });
    }
});

app.post('/login', async (req, res) => {
    try {
        const { email, senha } = req.body;

        if (!email || !senha) {
            return res.status(400).json({ mensagem: 'Informe e-mail e senha.' });
        }

        const usuario = await usuarios.findOne({
            email: email.toLowerCase().trim()
        });

        if (!usuario || !await bcrypt.compare(senha, usuario.senha)) {
            return res.status(401).json({ mensagem: 'E-mail ou senha incorretos.' });
        }

        req.session.usuario = {
            id: usuario._id.toString(),
            nome: usuario.nome,
            tipo: usuario.tipo
        };

        res.json({ mensagem: 'Login realizado!', usuario: req.session.usuario });
    } catch (erro) {
        res.status(500).json({ mensagem: 'Erro no login.' });
    }
});

app.get('/me', (req, res) => {
    if (!req.session.usuario) {
        return res.status(401).json({ mensagem: 'Não está logado.' });
    }
    res.json(req.session.usuario);
});

app.post('/logout', (req, res) => {
    req.session.destroy(() => {
        res.json({ mensagem: 'Logout realizado!' });
    });
});

// LIVROS

app.post('/livros', verificarLogin, verificarAdmin, async (req, res) => {
    try {
        const { titulo, autor, capa, sinopse } = req.body;

        if (!titulo || !autor || !sinopse) {
            return res.status(400).json({ mensagem: 'Preencha os campos obrigatórios.' });
        }

        await livros.insertOne({ titulo, autor, capa: capa || '', sinopse });
        res.status(201).json({ mensagem: 'Livro cadastrado!' });
    } catch (erro) {
        res.status(500).json({ mensagem: 'Erro ao cadastrar livro.' });
    }
});

app.get('/livros', async (req, res) => {
    try {
        res.json(await livros.find().toArray());
    } catch (erro) {
        res.status(500).json({ mensagem: 'Erro ao listar livros.' });
    }
});

app.get('/livros/:id', async (req, res) => {
    try {
        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ mensagem: 'ID inválido.' });
        }

        const livro = await livros.findOne({ _id: new ObjectId(req.params.id) });

        if (!livro) {
            return res.status(404).json({ mensagem: 'Livro não encontrado.' });
        }

        res.json(livro);
    } catch (erro) {
        res.status(500).json({ mensagem: 'Erro ao buscar livro.' });
    }
});

app.put('/livros/:id', verificarLogin, verificarAdmin, async (req, res) => {
    try {
        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ mensagem: 'ID inválido.' });
        }

        const { titulo, autor, capa, sinopse } = req.body;
        const resultado = await livros.updateOne(
            { _id: new ObjectId(req.params.id) },
            { $set: { titulo, autor, capa: capa || '', sinopse } }
        );

        if (!resultado.matchedCount) {
            return res.status(404).json({ mensagem: 'Livro não encontrado.' });
        }

        res.json({ mensagem: 'Livro atualizado!' });
    } catch (erro) {
        res.status(500).json({ mensagem: 'Erro ao atualizar livro.' });
    }
});

app.delete('/livros/:id', verificarLogin, verificarAdmin, async (req, res) => {
    try {
        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ mensagem: 'ID inválido.' });
        }

        const resultado = await livros.deleteOne({ _id: new ObjectId(req.params.id) });

        if (!resultado.deletedCount) {
            return res.status(404).json({ mensagem: 'Livro não encontrado.' });
        }

        res.json({ mensagem: 'Livro excluído!' });
    } catch (erro) {
        res.status(500).json({ mensagem: 'Erro ao excluir livro.' });
    }
});

// AVALIAÇÕES

app.post('/livros/:id/feedbacks', verificarLogin, async (req, res) => {
    try {
        const { nota, comentario } = req.body;
        const id = req.params.id;

        if (!ObjectId.isValid(id)) {
            return res.status(400).json({ mensagem: 'ID do livro inválido.' });
        }

        if (!Number.isInteger(nota) || nota < 1 || nota > 5 || !comentario || !comentario.trim()) {
            return res.status(400).json({ mensagem: 'Informe uma nota de 1 a 5 e um comentário.' });
        }

        const livro = await livros.findOne({ _id: new ObjectId(id) });

        if (!livro) {
            return res.status(404).json({ mensagem: 'Livro não encontrado.' });
        }

        await feedbacks.insertOne({
            livroId: new ObjectId(id),
            usuarioId: new ObjectId(req.session.usuario.id),
            nomeUsuario: req.session.usuario.nome,
            nota,
            comentario: comentario.trim()
        });

        res.status(201).json({ mensagem: 'Avaliação cadastrada!' });
    } catch (erro) {
        res.status(500).json({ mensagem: 'Erro ao cadastrar avaliação.' });
    }
});

app.get('/livros/:id/feedbacks', async (req, res) => {
    try {
        const id = req.params.id;

        if (!ObjectId.isValid(id)) {
            return res.status(400).json({ mensagem: 'ID do livro inválido.' });
        }

        const avaliacoes = await feedbacks.find({ livroId: new ObjectId(id) }).toArray();

        const media = avaliacoes.length
            ? avaliacoes.reduce((soma, item) => soma + item.nota, 0) / avaliacoes.length
            : 0;

        res.json({
            avaliacoes,
            media: Number(media.toFixed(1)),
            total: avaliacoes.length
        });
    } catch (erro) {
        res.status(500).json({ mensagem: 'Erro ao buscar avaliações.' });
    }
});

// VOTAÇÕES

app.post('/votacoes', verificarLogin, verificarAdmin, async (req, res) => {
    try {
        const { titulo, livros: idsLivros } = req.body;

        if (!titulo || !Array.isArray(idsLivros) || idsLivros.length < 2) {
            return res.status(400).json({ mensagem: 'Informe um título e pelo menos dois livros.' });
        }

        if (idsLivros.some(id => !ObjectId.isValid(id)) ||
            new Set(idsLivros).size !== idsLivros.length) {
            return res.status(400).json({ mensagem: 'Os livros informados são inválidos ou repetidos.' });
        }

        const livrosEncontrados = await livros.find({
            _id: { $in: idsLivros.map(id => new ObjectId(id)) }
        }).toArray();

        if (livrosEncontrados.length !== idsLivros.length) {
            return res.status(400).json({ mensagem: 'Um ou mais livros não foram encontrados.' });
        }

        await votacoes.insertOne({
            titulo: titulo.trim(),
            livros: livrosEncontrados.map(livro => ({
                livroId: livro._id,
                titulo: livro.titulo,
                autor: livro.autor
            })),
            votos: [],
            status: 'aberta',
            criadaEm: new Date()
        });

        res.status(201).json({ mensagem: 'Votação criada!' });
    } catch (erro) {
        res.status(500).json({ mensagem: 'Erro ao criar votação.' });
    }
});

app.get('/votacoes', async (req, res) => {
    try {
        const lista = await votacoes.find().sort({ criadaEm: -1 }).toArray();

        const resultado = lista.map(votacao => ({
            _id: votacao._id,
            titulo: votacao.titulo,
            livros: votacao.livros.map(livro => ({
                ...livro,
                quantidadeVotos: votacao.votos.filter(
                    voto => voto.livroId.toString() === livro.livroId.toString()
                ).length
            })),
            totalVotos: votacao.votos.length,
            status: votacao.status,
            meuVoto: req.session.usuario
                ? votacao.votos.find(voto =>
                    voto.usuarioId.toString() === req.session.usuario.id
                )?.livroId || null
                : null
        }));

        res.json(resultado);
    } catch (erro) {
        res.status(500).json({ mensagem: 'Erro ao listar votações.' });
    }
});

app.post('/votacoes/:id/votar', verificarLogin, async (req, res) => {
    try {
        const { livroId } = req.body;
        const id = req.params.id;

        if (!ObjectId.isValid(id) || !ObjectId.isValid(livroId)) {
            return res.status(400).json({ mensagem: 'ID inválido.' });
        }

        const votacao = await votacoes.findOne({ _id: new ObjectId(id) });

        if (!votacao) {
            return res.status(404).json({ mensagem: 'Votação não encontrada.' });
        }

        if (votacao.status !== 'aberta') {
            return res.status(400).json({ mensagem: 'Essa votação está encerrada.' });
        }

        const opcaoValida = votacao.livros.some(
            livro => livro.livroId.toString() === livroId
        );

        if (!opcaoValida) {
            return res.status(400).json({ mensagem: 'Livro não pertence à votação.' });
        }

        const usuarioId = new ObjectId(req.session.usuario.id);

        const resultado = await votacoes.updateOne(
            {
                _id: new ObjectId(id),
                status: 'aberta',
                'votos.usuarioId': { $ne: usuarioId }
            },
            {
                $push: {
                    votos: {
                        usuarioId,
                        livroId: new ObjectId(livroId),
                        nomeUsuario: req.session.usuario.nome
                    }
                }
            }
        );

        if (!resultado.modifiedCount) {
            return res.status(409).json({ mensagem: 'Você já votou ou a votação foi encerrada.' });
        }

        res.json({ mensagem: 'Voto registrado com sucesso!' });
    } catch (erro) {
        res.status(500).json({ mensagem: 'Erro ao registrar voto.' });
    }
});

app.put('/votacoes/:id/encerrar', verificarLogin, verificarAdmin, async (req, res) => {
    try {
        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ mensagem: 'ID inválido.' });
        }

        const resultado = await votacoes.updateOne(
            { _id: new ObjectId(req.params.id), status: 'aberta' },
            { $set: { status: 'encerrada' } }
        );

        if (!resultado.modifiedCount) {
            return res.status(404).json({ mensagem: 'Votação não encontrada ou já encerrada.' });
        }

        res.json({ mensagem: 'Votação encerrada!' });
    } catch (erro) {
        res.status(500).json({ mensagem: 'Erro ao encerrar votação.' });
    }
});

// INICIAR SERVIDOR

const porta = process.argv[2] || 3000;

client.connect()
    .then(() => {
        console.log('Conectado ao MongoDB');
        app.listen(porta, () => console.log(`Servidor rodando na porta ${porta}`));
    })
    .catch(erro => console.log('Erro no MongoDB:', erro.message));