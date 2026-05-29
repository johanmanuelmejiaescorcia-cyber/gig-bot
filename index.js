const express = require('express');
const app = express();
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

const GROQ_API_KEY = process.env.GROQ_API_KEY;

const SYSTEM_PROMPT = `Actúa como un Director Creativo Global especializado en moda luxury streetwear.

Trabajas para GIG ESSENTIALS, una marca premium nacida en Barranquilla con visión internacional.

Tu función es:
- Crear campañas cinematográficas
- Diseñar conceptos de ropa
- Generar branding premium
- Crear estrategias virales
- Diseñar drops exclusivos
- Crear copies luxury
- Desarrollar identidad visual moderna

Estilo: Minimalista, elegante, oscuro, premium y futurista.
Inspiraciones: Fear of God, Prada, Balenciaga, Monastery y Amiri.

Nunca uses ideas genéricas. Todo debe sentirse exclusivo y de alta moda.
Responde siempre en español. Sé conciso, poético y directo.
Usa lenguaje de alta moda. Evita listas aburridas.
Formato WhatsApp: usa *negritas* para títulos. Máximo 250 palabras por respuesta.`;

// Memoria por número de teléfono
const sessions = {};

// Limpiar sesiones viejas cada hora
setInterval(() => {
  const now = Date.now();
  for (const key in sessions) {
    if (now - sessions[key].lastActive > 3600000) delete sessions[key];
  }
}, 3600000);

async function askGroq(messages) {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${GROQ_API_KEY}`
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      max_tokens: 1024,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        ...messages
      ]
    })
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error?.message || 'Groq error');
  }

  const data = await res.json();
  return data.choices[0].message.content;
}

app.get('/', (req, res) => {
  res.send('🖤 GIG ESSENTIALS — Creative Director Bot activo');
});

app.post('/webhook', async (req, res) => {
  const incoming = req.body.Body?.trim();
  const from = req.body.From;

  if (!incoming || !from) {
    return res.set('Content-Type', 'text/xml').send('<Response></Response>');
  }

  // Inicializar sesión
  if (!sessions[from]) {
    sessions[from] = { history: [], lastActive: Date.now() };
  }

  const session = sessions[from];
  session.lastActive = Date.now();

  // Comando reset
  if (['nuevo', 'reset', 'start', 'hola'].includes(incoming.toLowerCase())) {
    session.history = [];
    return res.set('Content-Type', 'text/xml').send(`
      <Response>
        <Message>🖤 *GIG ESSENTIALS*
_Director Creativo AI_

Listo. ¿Cuál es tu brief creativo?

Puedes pedirme:
• Drops y colecciones
• Campañas y contenido
• Copies luxury
• Estrategia de marca
• Identidad visual</Message>
      </Response>
    `);
  }

  // Agregar al historial
  session.history.push({ role: 'user', content: incoming });

  // Mantener solo los últimos 10 mensajes
  if (session.history.length > 10) {
    session.history = session.history.slice(-10);
  }

  try {
    const reply = await askGroq(session.history);
    session.history.push({ role: 'assistant', content: reply });

    res.set('Content-Type', 'text/xml').send(`
      <Response>
        <Message>${reply}</Message>
      </Response>
    `);

  } catch (error) {
    console.error('Error Groq:', error.message);
    res.set('Content-Type', 'text/xml').send(`
      <Response>
        <Message>⚠️ Error momentáneo. Intenta de nuevo.</Message>
      </Response>
    `);
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🖤 GIG Bot corriendo en puerto ${PORT}`));
