module.exports = {
  // Apariencia general de VyperSMP Bot
  bot: {
    nombre: 'VyperSMP Bot',
    colorPrincipal: '#8B5CF6', // Morado Vyper
    colorExito: '#10B981',     // Verde
    colorError: '#EF4444',     // Rojo
    colorSorteo: '#F59E0B',    // Dorado
    footerTexto: 'VyperSMP Network • Todos los derechos reservados',
    logoUrl: 'https://i.imgur.com/tu-logo.png' // Cambia por el link de tu logo
  },

  // Configuración de Bienvenidas y Despedidas
  bienvenida: {
    activado: true,
    canalId: 'ID_DEL_CANAL_BIENVENIDAS',
    titulo: '¡Bienvenido/a a VyperSMP, {user}!',
    descripcion: 'Nos alegra verte por aquí, {mention}.\n\n📌 **IP Java & Bedrock:** `play.vypersmp.net`\n📜 Lee las reglas antes de entrar.\n👥 Contigo ya somos **{count}** miembros.',
    imagenBanner: 'https://i.imgur.com/tu-banner-bienvenida.png', // Opcional: pon '' si no quieres imagen
    rolAutomaticoId: '' // Opcional: pon el ID del rol de Usuario/Miembro o déjalo vacío ''
  },

  despedida: {
    activado: true,
    canalId: 'ID_DEL_CANAL_DESPEDIDAS',
    titulo: 'Un jugador ha abandonado VyperSMP',
    descripcion: '**{user}** ha salido del servidor. ¡Esperamos volver a verlo pronto!\n👥 Ahora somos **{count}** miembros.'
  },

  // Configuración del Sistema de Tickets
  tickets: {
    categoriaId: 'ID_DE_CATEGORIA_TICKETS', // Categoría donde se crearán los canales
    rolStaffId: 'ID_DEL_ROL_STAFF',         // Rol que podrá ver y atender los tickets
    canalLogsId: 'ID_DEL_CANAL_LOGS',       // Canal donde se avisa cuando se cierra un ticket (opcional)
    panelTitulo: '🎫 Centro de Soporte • VyperSMP',
    panelDescripcion: '¿Necesitas ayuda dentro del servidor, reportar a un jugador o consultar sobre rangos?\n\nPresiona el botón de abajo para abrir un **ticket privado** con nuestro equipo de Staff.',
    botonTexto: 'Abrir Ticket',
    botonEmoji: '📩',
    mensajeBienvenidaTicket: 'Hola {mention}, gracias por contactar al soporte de **VyperSMP**.\nDescribe tu problema con detalle y un miembro de <@&{staffRole}> te atenderá pronto.'
  }
};
