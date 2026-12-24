/* Alfa, el asistente virtual de CDA: responde preguntas al instante con información oficial de CDA Casa del Alfarero.
   Gratis y sin servidor: todo corre en el navegador con respuestas preparadas.
   El MISMO archivo va en la web (cdaministry.org) y en la app (app.cdaministry.org).
   Configuración (antes de cargar este archivo):
     window.CDA_ASISTENTE = { plataforma: "web" | "app", hoja: "URL /exec del Apps Script" }
   Para actualizar datos: editar DATOS y EVENTOS aquí abajo, y copiar el archivo a los dos repos. */
(function () {
  "use strict";
  var CFG = window.CDA_ASISTENTE || {};
  var APP = CFG.plataforma === "app";

  // ---------- Datos oficiales (fuente: cda-datos/datos-verificados.md) ----------
  var TEL = "(321) 315-1506", TEL_URI = "+13213151506";
  var CORREO = "cdaorlandoministry@gmail.com";
  var DIR = "9227 2nd Avenue, Suite 3, Orlando, FL 32824";
  var GMAPS = "https://www.google.com/maps/search/?api=1&query=9227+2nd+Avenue+Orlando+FL+32824";
  var AMAPS = "https://maps.apple.com/?q=CDA+Casa+del+Alfarero&address=9227+2nd+Avenue,+Orlando,+FL+32824";
  var YT = "https://www.youtube.com/@cdaministry4488";
  var IG = "https://ig.me/m/cdaministry";
  var FB = "https://www.facebook.com/share/18eT1Du1uz/";
  var ZEFFY = "https://www.zeffy.com/es-US/donation-form/diezmos-y-ofrendas-cda";
  var CITA = "https://calendar.google.com/calendar/appointments/schedules/AcZssZ3XdiZ4Gpck4za2HxzRnJJLzhEE5i2UcFqQXtQ54cqjdw5QikseNaf2wcPoY4D20Ffa-9sT3aAE";
  var CTS = "ctscdaorlando@gmail.com";
  var APPSTORE = "https://apps.apple.com/app/cda-casa-del-alfarero/id6843484651";
  var NOMBRE = "Alfa"; // nombre escogido por Octavio (22-dic-2026)

  // Reuniones fijas (hora de Orlando). d: 0 = domingo
  var FIJOS = [
    { d: 0, h: 12, m: 0, dur: 90, n: "Culto dominical (en español)" },
    { d: 1, h: 19, m: 0, dur: 180, n: "Instituto Bíblico" },
    { d: 2, h: 5, m: 0, dur: 60, n: "Oración por videollamada" },
    { d: 3, h: 19, m: 30, dur: 90, n: "Estudio bíblico y oración (en el templo y por Zoom)" },
    { d: 4, h: 5, m: 0, dur: 60, n: "Oración por videollamada" }
  ];
  // Eventos especiales. reemplaza: ocupa el lugar del culto fijo de esa hora. reg: texto del botón Regístrate de la página
  var EVENTOS = [
    { f: "2026-12-06", h: 12, m: 0, dur: 90, n: "Culto dominical con Santa Cena", txt: "Celebramos juntos la Santa Cena del Señor. ¡Ven con tu familia!", reemplaza: true },
    { f: "2026-12-27", h: 13, m: 30, dur: 120, n: "Mi Mejor Regalo · Especial de Navidad", txt: "Nueva fecha: lamentablemente se pospuso del 20 al domingo 27 de diciembre porque estamos remodelando el templo. ¡Te esperamos con toda tu familia! La entrada es gratis; si ya te registraste, tu registro sigue en pie.", reg: "Mi Mejor Regalo" }
  ];

  // Días sin reuniones fijas (feriados). aviso: lo que se dice ese día
  var SIN_FIJO = {
    "2026-12-24": "Por Nochebuena no hay actividades en la iglesia: se suspende la oración de las 5:00 am.",
    "2026-12-25": "Por Navidad no hay actividades en la iglesia: se suspenden las citas con el pastor."
  };
  var DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  var MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

  // ---------- Hora de Orlando ----------
  function ahoraOrlando() {
    var p = {};
    try {
      new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
        .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
      var y = +p.year, mo = +p.month, d = +p.day;
      return { fecha: new Date(Date.UTC(y, mo - 1, d)), min: (+p.hour % 24) * 60 + +p.minute };
    } catch (e) {
      var n = new Date();
      return { fecha: new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())), min: n.getHours() * 60 + n.getMinutes() };
    }
  }
  function ymd(f) { return f.toISOString().slice(0, 10); }
  function masDias(f, k) { return new Date(f.getTime() + k * 864e5); }
  function hora(h, m) { var ap = h >= 12 ? "pm" : "am", hh = h % 12 || 12; return hh + ":" + (m < 10 ? "0" : "") + m + " " + ap; }
  function fechaLarga(f) { return DIAS[f.getUTCDay()] + " " + f.getUTCDate() + " de " + MESES[f.getUTCMonth()]; }
  function itemsDelDia(f) {
    var k = ymd(f), ev = EVENTOS.filter(function (e) { return e.f === k; });
    var fijos = SIN_FIJO[k] ? [] : FIJOS.filter(function (r) {
      return r.d === f.getUTCDay() && !ev.some(function (e) { return e.reemplaza && e.h === r.h && e.m === r.m; });
    });
    return fijos.concat(ev).sort(function (a, b) { return (a.h * 60 + a.m) - (b.h * 60 + b.m); });
  }
  function proximos(cuantos) {
    var now = ahoraOrlando(), out = [];
    for (var k = 0; k < 9 && out.length < cuantos; k++) {
      var f = masDias(now.fecha, k);
      itemsDelDia(f).forEach(function (r) {
        var ini = r.h * 60 + r.m;
        if (out.length >= cuantos) return;
        if (k > 0 || ini + r.dur > now.min) out.push({ r: r, f: f, k: k, ya: k === 0 && ini <= now.min });
      });
    }
    return out;
  }
  function cuandoTexto(x) {
    if (x.ya) return "<b>ahora mismo</b> (empezó a las " + hora(x.r.h, x.r.m) + ")";
    var dia = x.k === 0 ? "hoy" : x.k === 1 ? "mañana" : "el " + fechaLarga(x.f);
    return "<b>" + dia + " a las " + hora(x.r.h, x.r.m) + "</b>";
  }
  function eventosFuturos() {
    var hoy = ymd(ahoraOrlando().fecha);
    return EVENTOS.filter(function (e) { return e.f >= hoy; });
  }

  // ---------- Acciones (botones dentro de las respuestas) ----------
  function ir(web, app) { return { ir: APP ? app : web }; }
  var A = {
    vivo: function () { return Object.assign({ t: "Ver el culto en vivo" }, ir("#en-vivo", "vivo")); },
    youtube: { t: "Abrir YouTube", href: YT },
    gmaps: { t: "Google Maps", href: GMAPS },
    amaps: { t: "Apple Maps", href: AMAPS },
    zeffy: { t: "Ofrendar con tarjeta", href: ZEFFY, fuerte: true },
    ofrendar: function () { return Object.assign({ t: "Ver formas de ofrendar" }, ir("#ofrendar", "ofrendar")); },
    cita: { t: "Agenda tu cita", href: CITA, fuerte: true },
    llamar: { t: "Enviar texto al " + TEL, href: "sms:" + TEL_URI }, // Octavio (22-dic): no recibir llamadas, solo mensajes de texto
    texto: { t: "Enviar texto al " + TEL, href: "sms:" + TEL_URI },
    correo: { t: "Enviar correo", href: "mailto:" + CORREO },
    ig: { t: "Instagram", href: IG },
    fb: { t: "Facebook", href: FB },
    orar: { t: "Escribir mi pedido de oración", form: "oracion", fuerte: true },
    preguntar: { t: "Enviar mi pregunta a la iglesia", form: "pregunta", fuerte: true },
    calendario: function () { return Object.assign({ t: "Ver calendario" }, ir("#horarios", "calendario")); },
    ministerios: function () { return Object.assign({ t: "Ver ministerios" }, ir("#ministerios", "visitanos")); },
    perfil: function () { return APP ? { t: "Llenar mi perfil", ir: "perfil", fuerte: true } : { t: "Abrir la app de CDA", href: "https://app.cdaministry.org/#perfil", fuerte: true }; },
    visita: function () { return Object.assign({ t: "Planifica tu visita" }, ir("#visitanos", "visitanos")); }
  };
  function acc(x) { return typeof x === "function" ? x() : x; }


  // Ministerios (fuente: sección Ministerios de cdaministry.org). Solo nombres públicos, nunca teléfonos ni datos personales.
  var MINIS = [
    { id: "adoracion", n: "Adoración · New Season Worship", lid: "Ángel Gómez", d: "Alabanza, danza y equipo de medios que sirven en cada culto.", k: { alabanza: 4, adoracion: 4, musica: 4, musico: 4, coro: 4, cantar: 4, canto: 3, cantante: 4, danza: 4, danzar: 4, bailar: 3, "new season": 5, worship: 4, banda: 3, guitarra: 4, piano: 4, bateria: 4, bajo: 2, instrumento: 4, tocar: 3, medios: 3, sonido: 3, camara: 2, proyeccion: 3 } },
    { id: "jovenes", n: "Jóvenes", lid: "Ruth Ayala", d: "Clase de jóvenes en inglés a la hora de la predicación del domingo, discipulado, actividades y amistad para crecer juntos en la fe.", k: { joven: 4, jovenes: 4, juventud: 4, youth: 4, "anointed youth": 5, muchacho: 3, muchachos: 3, adolescentes: 2 } },
    { id: "mujeres", n: "Mujeres", lid: "Pastora Andrea Orellana", d: "Discipulado y acompañamiento pastoral para las mujeres de la iglesia.", k: { mujeres: 4, mujer: 3, damas: 4, dama: 3, femenil: 4, hermanas: 2 } },
    { id: "hombres", n: "Hombres", lid: "Obispo Octavio Guillén", d: "Discipulado y compañerismo para los hombres de la iglesia.", k: { hombres: 4, hombre: 3, caballeros: 4, caballero: 3, varones: 4, varon: 3 } },
    { id: "intercesion", n: "Oración e intercesión", lid: "Rebeca Ayala", d: "Intercesión antes de cada culto, vigilias y ayuno congregacional.", k: { intercesion: 4, intercesor: 4, intercesores: 4, interceder: 4, vigilia: 4, vigilias: 4, "ministerio de oracion": 5, "grupo de oracion": 4, guerreros: 2 } },
    { id: "evangelismo", n: "Evangelismo · CDA Groups", lid: "coordina el Obispo Octavio Guillén", d: "Grupos pequeños y CDA en los Hogares para alcanzar a nuestra comunidad.", k: { evangelismo: 4, evangelizar: 4, evangelista: 3, alcance: 3, misionero: 2 } },
    { id: "ujieres", n: "Bienvenida y ujieres", lid: "Alexander Verdejo y Rebeca Ayala", d: "Te reciben desde el estacionamiento, te dan la bienvenida y preparan el café.", k: { ujier: 4, ujieres: 4, bienvenida: 3, recibir: 2, protocolo: 3, hospitalidad: 4, servidores: 2 } },
    { id: "administracion", n: "Administración", lid: "Ivelisse Negrón", d: "Coordina la administración de la iglesia y apoya a los pastores y ministerios.", k: { administracion: 4, administrativa: 4, administrador: 4, secretaria: 3, secretario: 3, tesorera: 2, tesorero: 2 } },
    { id: "comunicacion", n: "Comunicación", lid: "Marilyn Cardona", d: "Redes sociales, anuncios y contenido de la iglesia.", k: { comunicacion: 4, "redes sociales": 4, "las redes": 3, anuncios: 3, publicaciones: 3, contenido: 3, fotos: 2, fotografo: 3, diseno: 3, "community manager": 4, maneja: 2, "quien maneja": 3 } },
    { id: "liderazgo", n: "Liderazgo", lid: "Gilberto Jiménez", d: "Sirve junto a los pastores y al equipo de líderes de CDA.", k: { liderazgo: 4, gilberto: 4 } }
  ];
  MINIS.unshift({ id: "ninosmin", n: "Niños y Teens", lid: "Rosalie Tirado", d: "Clases para niños y teens en inglés a la hora de la predicación del domingo, con un equipo que cuida a cada niño.", k: {} });

  // ---------- Respuestas ----------
  var LISTA_HORARIOS =
    "<ul><li><b>Domingo 12:00 pm</b>: culto dominical (en español)</li>" +
    "<li><b>Lunes 7:00 a 10:00 pm</b>: Instituto Bíblico (CTS)</li>" +
    "<li><b>Martes y jueves 5:00 am</b>: oración por videollamada</li>" +
    "<li><b>Miércoles 7:30 pm</b>: estudio bíblico y oración, en el templo y por Zoom</li></ul>";

  function rProximo() {
    var p = proximos(2);
    if (!p.length) return { h: "Aquí tienes nuestros horarios:" + LISTA_HORARIOS, a: [A.calendario] };
    var h = "Nuestra próxima reunión es " + cuandoTexto(p[0]) + ": " + p[0].r.n + ".";
    if (p[1]) h += "<br>Después: " + p[1].r.n + ", " + cuandoTexto(p[1]).replace(/<\/?b>/g, "") + ".";
    var a = [A.calendario];
    if (/culto/i.test(p[0].r.n)) a.unshift(A.vivo, A.gmaps);
    if (/videollamada/i.test(p[0].r.n)) h += "<br>Para conectarte a la oración, escríbenos y te mandamos la información.";
    if (/Zoom/i.test(p[0].r.n)) h += "<br>Para el enlace de Zoom, escríbenos.";
    return { h: h, a: a };
  }
  function rDia(f, etiqueta) {
    var it = itemsDelDia(f);
    if (SIN_FIJO[ymd(f)] && !it.length) return { h: (etiqueta ? etiqueta.charAt(0).toUpperCase() + etiqueta.slice(1) + " (" + fechaLarga(f) + "): " : "El " + fechaLarga(f) + ": ") + SIN_FIJO[ymd(f)] + " ¡Feliz Navidad!", a: [A.calendario] };
    if (!it.length) return { h: "El " + DIAS[f.getUTCDay()] + " no tenemos reunión fija en la iglesia. Estos son nuestros horarios:" + LISTA_HORARIOS, a: [A.calendario] };
    var h = (etiqueta ? etiqueta.charAt(0).toUpperCase() + etiqueta.slice(1) + " (" + fechaLarga(f) + ")" : "El " + DIAS[f.getUTCDay()]) + " tenemos:<ul>" +
      it.map(function (r) { return "<li><b>" + hora(r.h, r.m) + "</b>: " + r.n + "</li>"; }).join("") + "</ul>";
    if (it.some(function (r) { return /videollamada/.test(r.n); })) h += "Para conectarte a la oración, escríbenos y te mandamos la información.";
    return { h: h, a: [A.calendario] };
  }
  function rEventos() {
    var ev = eventosFuturos();
    if (!ev.length) return { h: "Por ahora no hay eventos especiales anunciados. Te esperamos en nuestras reuniones de siempre:" + LISTA_HORARIOS, a: [A.calendario, A.ig] };
    var h = (ymd(ahoraOrlando().fecha) <= "2026-12-25" ? "<b>Ojo:</b> el 24 y 25 de diciembre (Nochebuena y Navidad) no hay actividades en la iglesia.<br>" : "") + "Estos son los próximos eventos especiales:<ul>" + ev.map(function (e) {
      var f = new Date(e.f + "T00:00:00Z");
      return "<li><b>" + e.n + "</b><br>" + fechaLarga(f) + ", " + hora(e.h, e.m) + ". " + e.txt + "</li>";
    }).join("") + "</ul>";
    var a = [];
    ev.forEach(function (e) { if (e.reg) a.push({ t: "Regístrate: " + e.reg, reg: e.reg, fuerte: true }); });
    a.push(A.calendario);
    return { h: h, a: a };
  }

  // k: palabras clave (con su peso). Frases con espacio valen si aparecen completas.
  var TEMAS = [
    { id: "saludo", chip: null, k: { hola: 3, buenas: 3, "buenos dias": 3, "buenas tardes": 3, "buenas noches": 3, bendicion: 2, saludo: 2, hey: 2, hi: 2, hello: 2, dios: 0.5, paz: 1 },
      r: function () { return { h: "¡Hola! Bendiciones 🙌 Soy " + NOMBRE + ". ¿En qué te puedo ayudar? Toca un tema o escribe tu pregunta.", chips: true }; } },
    { id: "gracias", k: { gracia: 3, amen: 3, bendiga: 2, perfecto: 2, excelente: 2, ok: 1, listo: 1, chevere: 2, genial: 2 },
      r: function () { return { h: "¡Amén! Gracias a ti. Si tienes otra pregunta, aquí estoy. ¡Dios te bendiga!" }; } },
    { id: "proximo", chip: "¿Cuándo es la próxima reunión?", k: { proximo: 3, proxima: 3, siguiente: 3, "esta semana": 3, ahorita: 2, ahora: 1.5 },
      r: rProximo },
    { id: "horarios", chip: "Horarios", k: { horario: 3, hora: 2, "cuando es el culto": 4, "cuando es la iglesia": 4, "cuando hay culto": 4, "que dias": 3, service: 3, time: 2, cuando: 1, reunion: 2, reunen: 2, servicio: 2, culto: 1.5, cultos: 2, misa: 2, dia: 1, semana: 1, abren: 2, actividade: 1.5, programa: 1.5 },
      r: function () { return { h: "Nuestros horarios (hora de Orlando):" + LISTA_HORARIOS + "El culto del domingo dura alrededor de hora y media (12:00 a 1:30 pm).", a: [A.calendario, A.vivo] }; } },
    { id: "domingo", k: { domingo: 3, dominical: 3, "culto dominical": 2, "12 pm": 2, mediodia: 2, dura: 2, "cuanto dura": 2, termina: 4, terminan: 4, "que esperar": 3, orden: 1 },
      r: function () {
        return { h: "El culto dominical es los <b>domingos a las 12:00 pm</b> y es en español. Así es un domingo:<ul>" +
          "<li><b>11:30 am</b>: los ujieres te reciben desde el estacionamiento y hay café en la entrada.</li>" +
          "<li><b>12:00 pm</b>: alabanza y adoración, ofrenda y testimonios.</li>" +
          "<li><b>12:50 pm</b>: predicación. Los niños, teens y jóvenes pasan a su clase en inglés.</li>" +
          "<li><b>1:20 pm</b>: ministración y oración.</li><li><b>1:30 pm</b>: cierre. ¡Quédate a conocer a la familia!</li></ul>", a: [A.gmaps, A.vivo] };
      } },
    { id: "visita", chip: "Es mi primera visita", k: { primera: 3, "primera vez": 4, nuevo: 2, nueva: 2, visitar: 3, visitarlo: 3, visitarle: 3, visita: 2, visitante: 3, conocer: 2, llegar: 1, cafe: 2, estacionamiento: 3, parqueo: 3, parking: 3, estacionar: 3, vestir: 3, visto: 2, vestimenta: 4, "como me visto": 5, "que ropa": 5, "ropa me pongo": 5, formal: 3, traje: 2, corbata: 3, jean: 4, jeans: 4, pantalon: 3, vestido: 3, "puedo ir": 3, "podemos ir": 4 },
      r: function () {
        return { h: "¡Qué alegría que quieras visitarnos! Te esperamos el <b>domingo a las 12:00 pm</b> en " + DIR + ". Desde las 11:30 am los ujieres te reciben en el estacionamiento y hay café en la entrada. El culto es en español y dura hora y media. Si traes niños, a la hora de la predicación pasan a su clase en inglés. Ven tal como estás: no hay un código de vestimenta.", a: [A.gmaps, A.amaps, A.visita] };
      } },
    { id: "direccion", chip: "¿Dónde están?", k: { donde: 3, direccion: 3, ubicacion: 3, ubicado: 3, ubican: 3, queda: 2, quedan: 3, dnde: 3, donde: 3, mapa: 3, llego: 3, llegar: 2, address: 3, lugar: 1.5, templo: 1.5, iglesia: 0.5, gps: 3, orlando: 1 },
      r: function () { return { h: "Estamos en <b>" + DIR + "</b> (CDA Casa del Alfarero). Hay estacionamiento y los ujieres te reciben desde ahí.", a: [A.gmaps, A.amaps] }; } },
    { id: "vivo", chip: "Ver en vivo", k: { vivo: 3, "en vivo": 3, transmision: 3, transmiten: 3, youtube: 3, online: 2, "en linea": 2, internet: 2, virtual: 2, ver: 1, video: 2, grabado: 2, predicacion: 1.5, mensaje: 1, live: 3, facebook: 0.5, link: 2, enlace: 2, "link del culto": 5, "ya empezo": 5, empezo: 3, predica: 3, predicas: 3, sermon: 3, sermones: 3, grabada: 2.5, "domingo pasado": 5, pasado: 2, anterior: 2, "ultimo culto": 5 },
      r: function () { return { h: "Transmitimos el culto dominical en vivo por YouTube, los <b>domingos a las 12:00 pm</b>, en el canal <b>@cdaministry4488</b>. Ahí también están los cultos anteriores.", a: [A.vivo, A.youtube] }; } },
    { id: "ofrendar", chip: "Ofrendar", k: { ofrenda: 3, ofrendar: 3, diezmo: 3, diezmar: 3, donar: 3, dono: 3, donativo: 3, donacion: 3, dar: 1, zelle: 3, paypal: 3, zeffy: 3, tarjeta: 2, pagar: 1.5, pago: 1.5, dinero: 2, apoyar: 1.5, aportar: 2, misiones: 2, sembrar: 2, siembra: 2, cheque: 2, "apple pay": 3, "google pay": 3 },
      r: function () {
        return { h: "¡Gracias por tu generosidad! Puedes ofrendar así:<ul>" +
          "<li><b>Con tarjeta, Apple Pay o Google Pay</b> (en línea, sin comisión): escoge Diezmo, Ofrenda, Ofrenda de amor a los pastores, Misiones o CDA Groups.</li>" +
          "<li><b>Zelle</b> (sin comisión): oficinacdaorlando@hotmail.com</li>" +
          "<li><b>PayPal</b>: @CDA ORLANDO INC.</li>" +
          "<li><b>En el culto</b> del domingo.</li></ul>En el memo escribe “Diezmo”, “Ofrenda” o el proyecto.", a: [A.zeffy, A.ofrendar] };
      } },
    { id: "ninos", chip: "Clases para niños", k: { nino: 3, ninos: 3, hijo: 3, hija: 3, hijos: 3, teen: 3, teens: 3, adolescente: 3, kids: 3, "escuela dominical": 5, guarderia: 3, rosalie: 3, tirado: 3, nenes: 3, nene: 3, salon: 2, escuelita: 3, bebe: 3, clase: 1.5, familia: 1 },
      r: function () { return { h: "Los domingos, a la hora de la predicación (12:50 pm), los <b>niños, teens y jóvenes</b> pasan cada uno a su salón para su clase, <b>en inglés</b>. Los adultos se quedan en el culto con el pastor. Hay un equipo que cuida a cada niño. El ministerio de Niños y Teens lo lidera Rosalie Tirado, y el de Jóvenes, Ruth Ayala.", a: [A.ministerios] }; } },
    { id: "idioma", k: { ingles: 3, english: 3, "in english": 5, "en ingles": 4, espanol: 3, spanish: 3, idioma: 3, language: 3, bilingue: 3, habla: 1 },
      r: function () { return { h: "El culto dominical es <b>en español</b>. Las clases de niños, teens y jóvenes (a la hora de la predicación) son <b>en inglés</b>." }; } },
    { id: "miercoles", k: { miercoles: 3, estudio: 3, "estudio biblico": 3, zoom: 3, "link del zoom": 5, "link de zoom": 5, hibrido: 3, biblia: 1.5 },
      r: function () { return { h: "Los <b>miércoles a las 7:30 pm</b> tenemos estudio bíblico y oración para toda la congregación. Es híbrido: puedes venir al templo o conectarte por Zoom. Para el enlace de Zoom, escríbenos.", a: [A.texto, A.correo] }; } },
    { id: "oracion5", k: { madrugada: 3, temprano: 3, "5 am": 3, "5am": 3, videollamada: 3, martes: 2, jueves: 2, intercesion: 2, conectarme: 2, conectar: 1.5 },
      r: function () { return { h: "Los <b>martes y jueves a las 5:00 am</b> oramos juntos por videollamada desde casa. Si quieres la información para conectarte, escríbenos y te la mandamos.", a: [A.texto, A.correo, A.orar] }; } },
    { id: "pedido", chip: "Pedir oración", k: { orar: 3, oracion: 2.5, pedido: 3, "oren por": 4, "oracion por": 3, enfermo: 3, enferma: 3, enfermedad: 3, salud: 2, necesito: 1, ayuda: 1, problema: 2, triste: 3, sanidad: 3, "momento dificil": 5, dificil: 3, ansiedad: 3, depresion: 3, deprimido: 3, deprimida: 3, angustia: 3, duelo: 3, fallecio: 3, murio: 3, "por mi": 1, hospital: 3, peticion: 3, oremos: 3 },
      r: function () { return { h: "Será un privilegio orar por ti 🙏 Escribe tu pedido aquí y lo recibe el equipo pastoral de CDA. Solo el equipo de la iglesia lo ve. También oramos juntos los martes y jueves a las 5:00 am por videollamada.", a: [A.orar, A.llamar] }; } },
    { id: "instituto", chip: "Instituto Bíblico", k: { instituto: 3, cts: 3, teologia: 3, teologico: 3, estudiar: 2, curso: 2, cursos: 2, lunes: 2, seminario: 3, formacion: 2, ministerial: 2, matricula: 3, inscribirme: 1, "estudiar online": 5, "estudiar en linea": 5, "clases en linea": 4, "clases online": 4 },
      r: function () { return { h: "El <b>Instituto Bíblico</b> es los <b>lunes de 7:00 a 10:00 pm</b>: formación bíblica y ministerial con el CTS, Centro Híbrido Orlando, presencial y en línea. Lo dirige la Pastora Andrea Orellana. Para inscribirte o preguntar, escribe a <b>" + CTS + "</b>.", a: [{ t: "Escribir al Instituto", href: "mailto:" + CTS, fuerte: true }] }; } },
    { id: "cita", chip: "Cita con el pastor", k: { cita: 3, consejeria: 3, consejo: 3, aconsejar: 3, "hablar con el pastor": 4, "hablar con la pastora": 5, "con la pastora": 4, "con el pastor": 2, reunirme: 3, consulta: 2, agendar: 3, appointment: 3, matrimonio: 2, consejero: 3 },
      r: function () {
        return { h: "Puedes agendar una cita de <b>30 minutos</b> con el Obispo Octavio Guillén, en el templo o por video (Google Meet). Horarios (hora de Orlando):<ul>" +
          "<li><b>Martes</b>: 9:00 am a 12:00 pm y 6:00 a 8:00 pm</li><li><b>Miércoles</b>: 6:00 a 7:00 pm</li><li><b>Viernes</b>: 6:00 a 8:00 pm</li></ul>La confirmación y el enlace de Meet te llegan a tu correo." + (ymd(ahoraOrlando().fecha) <= "2026-12-25" ? "<br><b>Ojo:</b> el viernes 25 de diciembre no hay citas por Navidad." : ""), a: [A.cita] };
      } },
    { id: "pastores", k: { pastor: 2.5, pastora: 3, pastores: 3, obispo: 3, octavio: 3, andrea: 3, guillen: 3, orellana: 3, lider: 1, quien: 1, dirige: 2 },
      r: function () { return { h: "Nuestros pastores son el <b>Obispo Octavio Guillén</b>, pastor principal, y la <b>Pastora Andrea Orellana</b>, pastora ejecutiva y directora del Instituto Bíblico. Si quieres hablar con el pastor, puedes agendar una cita.", a: [A.cita] }; } },
    { id: "ministerios", chip: "Ministerios", k: { ministerio: 3, ministerios: 3, servir: 3, sirvo: 2, voluntario: 3, ayudar: 1.5, involucrar: 3, unirme: 2, participar: 2, "ayudar en la iglesia": 5, "como puedo ayudar": 4, lideres: 3, "los lideres": 3, equipo: 1.5 },
      r: function () {
        return { h: "¡Hay un lugar para ti! Nuestros ministerios:<ul>" +
          MINIS.map(function (m) { return "<li><b>" + m.n + "</b>: " + m.lid + "</li>"; }).join("") + "</ul>" +
          "Para servir, llena tu perfil en la app y marca dónde te gustaría servir. Te contactamos.", a: [A.perfil, A.ministerios] };
      } },
    { id: "eventos", chip: "Próximos eventos", k: { evento: 3, eventos: 3, actividad: 2.5, especial: 2, navidad: 3, navideno: 3, christmas: 3, "mi mejor regalo": 4, regalo: 2, "santa cena": 4, cena: 2, comunion: 3, celebracion: 1.5, fiesta: 2, programa: 1, concierto: 2 },
      r: rEventos },
    { id: "registro", k: { registro: 3, registrar: 3, registrarme: 3, inscribir: 3, inscripcion: 3, boleto: 3, entrada: 2, ticket: 3, apuntarme: 3, cupo: 2, reservar: 2, gratis: 1.5, cuesta: 1.5, costo: 1.5 },
      r: function () {
        var ev = eventosFuturos().filter(function (e) { return e.reg; });
        if (!ev.length) return rEventos();
        var e = ev[0], f = new Date(e.f + "T00:00:00Z");
        return { h: "Para <b>" + e.n + "</b> (" + fechaLarga(f) + ", " + hora(e.h, e.m) + ") toca <b>Regístrate</b>. Es gratis: pones tu nombre y cuántos vienen, y te llega tu boleto con código para la entrada.", a: [{ t: "Regístrate: " + e.reg, reg: e.reg, fuerte: true }] };
      } },
    { id: "contacto", chip: "Hablar con una persona", k: { telefono: 3, llamar: 3, llamada: 3, "puedo llamar": 4, numero: 3, contacto: 3, contactar: 3, comunicar: 2, correo: 3, email: 3, mail: 2, whatsapp: 3, texto: 2, mensaje: 1, persona: 3, humano: 3, alguien: 2, oficina: 3, redes: 3, instagram: 3, facebook: 2.5, escribir: 1.5, hablar: 1.5 },
      r: function () { return { h: "¡Con gusto te atendemos! Envíanos un mensaje de texto al <b>" + TEL + "</b> (solo mensajes de texto, no recibimos llamadas), escribe a <b>" + CORREO + "</b>, o búscanos en Instagram (@cdaministry) y Facebook. También puedes dejar tu pregunta aquí y te respondemos.", a: [A.llamar, A.texto, A.correo, A.ig, A.fb, A.preguntar] }; } },
    { id: "nosotros", k: { quienes: 1, "quienes son": 2, "que iglesia": 4, "que tipo de iglesia": 4, denominacion: 3, "iglesia de dios": 4, cristiana: 2, evangelica: 3, pentecostal: 3, catolica: 3, catolico: 3, bautista: 3, adventista: 3, region: 3, "region sureste": 4, "cuantos anos": 4, "anos tienen": 3, creen: 3, creencia: 3, historia: 3, "casa del alfarero": 3, alfarero: 2, nombre: 1.5, significa: 2, anos: 1.5, vasijas: 3, lema: 3, vision: 2, mision: 0.5 },
      r: function () { return { h: "Somos <b>CDA Casa del Alfarero</b>, una iglesia hispana de la <b>Iglesia de Dios</b>, Región Sureste Hispana, con más de diez años en Orlando. Somos una familia de muchas naciones. Nuestro lema: <i>“Transformados en las manos del Alfarero”</i> (Proyecto Vasijas Nuevas), inspirado en Jeremías 18:3-4.", a: [A.visita] }; } },
    { id: "pastoral", k: { bautismo: 3, bautizar: 3, bautizarme: 3, bautizo: 3, boda: 3, casarme: 3, casar: 2, membresia: 3, miembro: 2.5, presentacion: 2, "presentar a mi": 5, "presentar al bebe": 6, "presentacion de nino": 6, funeral: 3, dedicar: 2, consejeria: 1 },
      r: function () { return { h: "Para eso lo mejor es hablar directamente con el pastor. Agenda una cita y él te orienta sobre los pasos. Si quieres ser miembro, también puedes llenar tu perfil en la app.", a: [A.cita, A.perfil, A.llamar] }; } },
    { id: "bot", k: { "quien eres": 4, "como te llamas": 4, "tu nombre": 3, alfa: 2.5, alpha: 2.5, alfha: 2.5, asistente: 2, robot: 3, "eres humano": 4, "eres real": 4, "eres una persona": 4, ia: 2, "inteligencia artificial": 4, chatbot: 3 },
      r: function () { return { h: "Me llamo <b>" + NOMBRE + "</b> 😊 Soy el asistente virtual de CDA Casa del Alfarero. Mi trabajo es ayudarte a conocer la iglesia y conectarte con ella. No soy una persona: respondo con la información pública de CDA. Si necesitas a alguien del equipo, te pongo en contacto.", a: [A.preguntar, A.llamar], chips: true }; } },
    { id: "adios", k: { adios: 3, chao: 3, bye: 3, "hasta luego": 4, "nos vemos": 4, "buenas noches": 1 },
      r: function () { return { h: "¡Dios te bendiga! Aquí estaré cuando me necesites. Te esperamos el <b>domingo a las 12:00 pm</b> 🙌" }; } },
    { id: "jesus", chip: "Quiero conocer a Jesús", k: { jesus: 3, cristo: 3, salvacion: 4, salvo: 3, "conocer a jesus": 5, "cambiar mi vida": 5, "nueva vida": 4, "vida nueva": 4, arrepentir: 3, convertirme: 4, "aceptar a cristo": 5, convertirme: 4, "nacer de nuevo": 4, perdon: 3, pecado: 3, "como ser cristiano": 5, fe: 1.5, creer: 2, "empezar de nuevo": 4 },
      r: function () { return { h: "¡Qué alegría que quieras conocer a Jesús! Él te ama y quiere darte vida nueva. La Biblia dice: <i>“Que si confesares con tu boca que Jesús es el Señor, y creyeres en tu corazón que Dios le levantó de los muertos, serás salvo.”</i> (Romanos 10:9, RVR1960).<br>Puedes hablar con Él ahora mismo en oración, con tus propias palabras. Y nos encantaría acompañarte: ven el domingo a las 12:00 pm o habla con el pastor.", a: [A.cita, A.orar, A.visita] }; } },
    { id: "pilares", k: { pilare: 4, pilar: 3, vision: 3, mision: 4, proposito: 3, "por que existen": 5, "a que se dedican": 4, "que hacen": 3, objetivo: 2, "hechos 2": 4, celebracion: 2, educacion: 3, consagracion: 4, ayuno: 3, ayunar: 3, retiro: 4, retiros: 4, vigilia: 3, "de casa en casa": 4 },
      r: function () { return { h: "Nuestra misión: existimos para <b>evangelizar</b> vidas con las buenas nuevas, <b>afirmar</b> con seguimiento espiritual, <b>discipular</b> y <b>enviar</b> líderes para extender el Reino de Dios.<br>Queremos ser una iglesia viva toda la semana, no solo el domingo. Como la iglesia de Hechos 2, organizamos nuestra vida en <b>cuatro pilares</b>:<ul><li><b>Celebración</b>: el culto del domingo y los cultos de ministerios, con alabanza y danza.</li><li><b>Educación</b>: el Instituto Bíblico los lunes y los estudios bíblicos.</li><li><b>Evangelismo</b>: CDA Groups, CDA en los Hogares y eventos para alcanzar a la comunidad.</li><li><b>Consagración</b>: vida de oración y ayuno congregacional, y retiros espirituales tres veces al año.</li></ul>", a: [A.calendario] }; } },
    { id: "grupos", k: { "cda groups": 5, "cda en los hogares": 5, hogares: 4, hogar: 2, casas: 3, "en las casas": 5, "casa en casa": 5, "grupo pequeno": 5, "grupos pequenos": 5, celula: 4, celulas: 4, "grupo en casa": 5 },
      r: function () { return { h: "<b>CDA Groups</b> y <b>CDA en los Hogares</b> son grupos pequeños que se reúnen de casa en casa para crecer juntos y alcanzar a nuestra comunidad. Para unirte, llena tu perfil y marca “Unirme a un grupo CDA en los Hogares”: te contactamos.", a: [A.perfil, A.llamar] }; } },
    { id: "recibo", k: { recibo: 4, recibos: 4, impuesto: 4, impuestos: 4, taxes: 4, tax: 3, deducible: 4, deducir: 4, "comprobante": 4, "estado de cuenta": 3, "501": 3 },
      r: function () { return { h: "Si ofrendas en línea con tarjeta (Zeffy), te llega un recibo a tu correo al instante. Para un resumen de tus ofrendas por otros medios, envíanos un mensaje de texto o un correo y la oficina te ayuda.", a: [A.correo, A.llamar] }; } },
    { id: "ayuda", k: { "ayuda economica": 5, comida: 4, alimento: 4, alimentos: 4, renta: 4, despensa: 4, ropa: 3, necesidad: 3, "no tengo trabajo": 5, desempleado: 4, crisis: 3, emergencia: 3, albergue: 4 },
      r: function () { return { h: "Lamentamos que estés pasando por un momento difícil. Envíanos un mensaje de texto al <b>" + TEL + "</b> o escríbenos, y el equipo pastoral te orienta. También podemos orar por ti.", a: [A.llamar, A.texto, A.orar] }; } },
    { id: "privacidad", k: { privacidad: 4, privado: 3, datos: 2.5, "mis datos": 4, seguro: 1.5, seguridad: 2, borrar: 3, eliminar: 3, "quien ve": 4, anuncios: 3, rastreo: 3 },
      r: function () { return { h: "Tus datos están cuidados: la app no tiene anuncios ni rastreo, y no hay que crear cuenta. Tu perfil se guarda en tu teléfono y se envía solo a la oficina de CDA. Si quieres que borremos tus datos, escríbenos a <b>" + CORREO + "</b>.", a: [{ t: "Política de privacidad", href: "https://cdaministry.org/privacidad/" }, A.correo] }; } },
    { id: "recuperar", k: { recuperar: 4, "se borro": 5, "se me borro": 5, perdi: 3, "perdi mi perfil": 5, codigo: 2.5, "otro telefono": 4, "telefono nuevo": 4, "cambie de telefono": 5 },
      r: function () { return { h: "Si tu perfil se borró o cambiaste de teléfono, entra a <b>Perfil</b> y busca “¿Ya habías llenado tu perfil?”. Pon el correo que usaste y te enviamos un código de 6 números para recuperarlo. Para que no se borre, instala la app en tu teléfono.", a: [A.perfil] }; } },
    { id: "app", k: { app: 3, aplicacion: 3, descargar: 3, instalar: 3, celular: 1.5, telefono: 0.5, perfil: 2.5, iphone: 2, android: 2, pagina: 1, web: 1.5 },
      r: function () {
        return APP
          ? { h: "En la sección <b>Perfil</b> de esta app puedes contarnos de ti (miembro o visita) y dónde te gustaría servir. Lo recibe la oficina de CDA. Para compartir la app: en iPhone está en el App Store, y en cualquier teléfono se abre en <b>app.cdaministry.org</b>.", a: [A.perfil, { t: "App Store", href: APPSTORE }] }
          : { h: "La app de CDA es gratis. En iPhone búscala en el App Store como “CDA Casa del Alfarero”. En cualquier teléfono también puedes abrir <b>app.cdaministry.org</b> y escoger “Agregar a pantalla de inicio”. Ahí tienes el culto en vivo, el calendario, ofrendas y tu perfil.", a: [{ t: "Abrir la app", href: "https://app.cdaministry.org", fuerte: true }, { t: "App Store", href: APPSTORE }] };
      } }
  ];

  MINIS.forEach(function (m) {
    if (!Object.keys(m.k).length) return;
    var k = Object.assign({}, m.k);
    norm(m.lid).split(" ").forEach(function (w) { if (w.length >= 4 && " obispo pastora octavio andrea guillen orellana coordina ".indexOf(" " + w + " ") < 0) k[w] = 3; });
    TEMAS.push({ id: m.id, k: k, r: function () {
      return { h: "<b>" + m.n + "</b>: " + m.d + " Líder: <b>" + m.lid.replace(/^coordina el /, "") + "</b>." +
        "<br>Si quieres servir aquí, llena tu perfil en la app y marca este ministerio, o escríbenos y te ponemos en contacto con el equipo. (Por privacidad, no damos teléfonos personales de los líderes.)", a: [A.perfil, A.preguntar] };
    } });
  });

  // ---------- Comprensión del texto ----------
  var VACIAS = " que de la el los las un una unos unas y o a e en es son por para con se me mi mis te tu tus su sus le les lo al del como hay tiene tienen tengo ustedes usted yo quiero quisiera saber puedo puede podria cual cuales cuanto cuanta cuantos cuantas si no muy mas este esta estos esas eso ese the is ";
  function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ñ/g, "n").replace(/[^a-z0-9]+/g, " ").trim(); }
  function raiz(w) { if (w.length > 3 && w.slice(-1) === "s") w = w.slice(0, -1); if (w.length > 4 && w.slice(-1) === "e") w = w.slice(0, -1); return w; }
  function palabras(s) { return norm(s).split(" ").filter(function (w) { return w && VACIAS.indexOf(" " + w + " ") < 0; }).map(raiz); }
  function lev(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      var cur = [i], mn = i;
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (cur[j] < mn) mn = cur[j];
      }
      if (mn > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }
  // Prepara las palabras clave una sola vez
  TEMAS.forEach(function (t) {
    var vistos = {};
    t.kk = [];
    Object.keys(t.k).forEach(function (k) {
      var n = norm(k).split(" ").map(raiz).join(" ");
      if (vistos[n]) { vistos[n].p = Math.max(vistos[n].p, t.k[k]); return; }
      vistos[n] = { w: n, frase: n.indexOf(" ") > 0, p: t.k[k] };
      t.kk.push(vistos[n]);
    });
    t.exactas = vistos;
  });
  function puntuar(texto) {
    var ws = palabras(texto), plano = " " + norm(texto).split(" ").map(raiz).join(" ") + " ";
    return TEMAS.map(function (t) {
      var s = 0;
      t.kk.forEach(function (k) {
        if (k.frase) { if (plano.indexOf(" " + k.w + " ") >= 0) s += k.p; return; }
        var hit = 0;
        ws.forEach(function (w) {
          if (w === k.w) hit = 1;
          else if (!hit && w.length >= 5 && k.w.length >= 5 && !t.exactas[w]) {
            var max = Math.min(w.length, k.w.length) >= 8 ? 2 : 1;
            if (lev(w, k.w, max) <= max) hit = Math.max(hit, 0.8);
          }
        });
        s += hit * k.p;
      });
      return { t: t, s: s };
    }).sort(function (a, b) { return b.s - a.s; });
  }
  function diaPedido(texto) {
    var n = " " + norm(texto) + " ", now = ahoraOrlando();
    if (/ (hoy|esta noche|esta tarde|hoy en la noche|ahorita) /.test(n)) return { f: now.fecha, et: "hoy" };
    if (/ manana /.test(n) && !/ (en|por|de) la manana /.test(n)) return { f: masDias(now.fecha, 1), et: "mañana" };
    var mm = n.match(/ (?:el )?(\d{1,2}) de (enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre) /) || n.match(/ el (\d{1,2}) /);
    if (mm) {
      var d = +mm[1], mes = mm[2] ? MESES.indexOf(mm[2]) : now.fecha.getUTCMonth(), y = now.fecha.getUTCFullYear();
      if (d >= 1 && d <= 31) {
        var f = new Date(Date.UTC(y, mes, d));
        if (f < masDias(now.fecha, -1)) f = mm[2] ? new Date(Date.UTC(y + 1, mes, d)) : new Date(Date.UTC(y, mes + 1, d));
        return { f: f, et: null };
      }
    }
    var nombres = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"];
    for (var i = 0; i < 7; i++) if (n.indexOf(" " + nombres[i]) >= 0) {
      var k = (i - now.fecha.getUTCDay() + 7) % 7;
      return { f: masDias(now.fecha, k), et: null };
    }
    return null;
  }
  // Preguntas sensibles: datos personales, dinero interno, política, chismes. Se responden con amabilidad y sin datos.
  var PERSONAS = "(pastor|pastora|obispo|octavio|andrea|guillen|orellana|lider|lideres|ujier|hermano|hermana|miembro|miembros|ivelisse|ivy|angel|gomez|ruth|ayala|rebeca|beky|alexander|verdejo|rosalie|tirado|marilyn|cardona|gilberto|jimenez|negron)";
  var SENSIBLE = [
    new RegExp("(telefono|numero|celular|cel|whatsapp|correo|email|direccion|casa|vive|viven|domicilio|redes|instagram|facebook)( \\w+){0,4} (de|del|de la|de los)( \\w+){0,2} " + PERSONAS),
    new RegExp("(vive|viven|edad|anos tiene|cumpleanos|esposa|esposo|casado|casada|salario|sueldo|gana)( \\w+){0,3} " + PERSONAS),
    new RegExp(PERSONAS + "( \\w+){0,3} (vive|viven|telefono personal|numero personal|celular|edad|anos tiene|cumpleanos|esposa|esposo|casado|casada|novia|novio|divorci|hijos tiene|salario|sueldo|gana|cobra|paga)"),
    /(cuanto|cuantos|que tanto) (gana|cobra|le pagan|paga)/,
    /(salario|sueldo) /,
    /(cuanto|cuanta) (dinero|plata)( \w+){0,4} (recog|entra|tiene|junta|reciben|recaud)/,
    /(finanzas|presupuesto|cuentas bancarias|estado de cuenta|balance) (de la iglesia|internas|de cda)/,
    /quien(es)? (diezma|diezman|diezmo|ofrenda|ofrendan|ofrendo|dio|dieron|da mas|aporta|aporto)/,
    /cuant[oa]s? (se )?(recog|recaud|junt|entr|hay en)/,
    /(ofrenda|ofrendas|diezmo|diezmos)( \w+){0,3} (recog|recaud|junt)/,
    /(que paso con|que le paso a|por que se fue) (el|la|los|las)? ?(hermano|hermana|pastor|pastora|lider|miembro|familia)/,
    /(hermano|hermana|miembro|lider|familia)( \w+){0,3} se fue/,
    /(cuanto|que) (diezma|dio|ofrendo|aporto) /,
    /(lista|base de datos|nombres|telefonos|datos|correos) (de|con) (los )?(miembros|hermanos|la congregacion|personas|visitantes)/,
    /(votar|voto|partido|politica|politico|trump|biden|republicano|democrata|elecciones)/,
    /(chisme|problema interno|problemas internos|pelea|peleas|escandalo|se fue de la iglesia|por que se fue|lo botaron|la botaron|disciplina de)/,
    /(contrasena|clave|password|codigo de acceso|clave de entrada)/,
    /(pedidos de oracion de|que pidio|por quien piden|quien pidio oracion)/
  ];
  function esSensible(texto) {
    var n = " " + norm(texto) + " ";
    return SENSIBLE.some(function (re) { return re.test(n); });
  }
  function rSensible(texto) {
    if (/(votar|voto|partido|politica|politico|trump|biden|republicano|democrata|elecciones)/.test(norm(texto)))
      return { h: "Como iglesia no damos opiniones de política ni de partidos 🙏 Oramos por nuestras autoridades y por nuestra nación. Si quieres conversar de esto con el pastor, puedes agendar una cita.", a: [A.cita] };
    return { h: "Esa información es privada y no la comparto 🙏 Cuidamos los datos personales de nuestros pastores, líderes y miembros, y los asuntos internos de la iglesia. Si necesitas hablar con alguien en particular, envía tu mensaje a la iglesia y el equipo de CDA te pone en contacto.", a: [A.preguntar, A.texto, A.correo] };
  }

  function responder(texto, previo) {
    if (esSensible(texto)) { var rs = rSensible(texto); rs._id = "sensible"; return rs; }
    var r0 = responder1(texto);
    if (r0) return r0;
    // Seguimiento: "¿y a qué hora?", "¿y dónde?" usan el tema de la pregunta anterior
    if (previo && palabras(texto).length <= 4) {
      var r1 = responder1(previo + " " + texto);
      if (r1) return r1;
    }
    return null;
  }
  function responder1(texto) {
    var ranking = puntuar(texto), top = ranking[0], dia = diaPedido(texto);
    // Preguntas por un día concreto ("¿hay culto el sábado?", "¿qué hay hoy?")
    var DIA_TEMA = { domingo: [0], instituto: [1], oracion5: [2, 4], miercoles: [3] };
    if (dia) {
      var propio = DIA_TEMA[top.t.id];
      if (top.s < 3 || /^(horarios|proximo)$/.test(top.t.id) || (propio && propio.indexOf(dia.f.getUTCDay()) < 0) || dia.et) { var rd = rDia(dia.f, dia.et); rd._id = "dia"; return rd; }
    }
    if (top.s < 2) return null;
    var r = top.t.r(); r._id = top.t.id;
    var seg = ranking[1];
    if (seg && seg.s >= 2 && seg.s >= top.s - 1 && seg.t.chip && seg.t.id !== top.t.id) r.mas = seg.t;
    return r;
  }

  // ---------- Interfaz ----------
  var CSS =
    ".cdab-wrap{position:fixed;z-index:2147483000;right:20px;bottom:20px;width:380px;height:min(640px,calc(100vh - 40px));height:min(640px,calc(100dvh - 40px));display:flex;flex-direction:column;background:#fff;color:#171a21;border-radius:22px;box-shadow:0 24px 60px rgba(23,32,64,.28);overflow:hidden;font-family:var(--body,Inter,system-ui,-apple-system,'Segoe UI',sans-serif);font-size:15px;line-height:1.5;-webkit-font-smoothing:antialiased}" +
    ".cdab-wrap[hidden]{display:none!important}" +
    ".cdab-wrap *{box-sizing:border-box}" +
    "@media (max-width:600px){.cdab-wrap{inset:0;width:auto;height:auto;border-radius:0;padding-top:env(safe-area-inset-top,0px)}}" +
    ".cdab-head{display:flex;align-items:center;gap:12px;padding:14px 14px 14px 16px;background:radial-gradient(130% 160% at 20% 0%,#2766cc 0%,#123b94 50%,#081d52 100%);color:#fff;border-bottom:3px solid #d6a842}" +
    ".cdab-av{width:42px;height:42px;border-radius:50%;background:linear-gradient(135deg,#7d5212,#e9c86e 45%,#b9852a);color:#06153d;box-shadow:0 0 0 2px rgba(255,255,255,.35);display:grid;place-items:center;font-family:var(--display,Montserrat,system-ui,sans-serif);font-weight:900;font-size:.85rem;letter-spacing:.02em;flex:none}" +
    ".cdab-tt{flex:1;min-width:0}.cdab-tt b{display:block;font-family:var(--display,Montserrat,system-ui,sans-serif);font-weight:800;font-size:1.05rem;line-height:1.2}" +
    ".cdab-tt small{display:flex;align-items:center;gap:6px;font-size:.8rem;color:#dfe8ff}.cdab-tt small:before{content:'';width:8px;height:8px;border-radius:50%;background:#1f9d55}" +
    ".cdab-x{all:unset;cursor:pointer;width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.14);color:#fff;font-size:22px;line-height:1}" +
    ".cdab-x:focus-visible,.cdab-chip:focus-visible,.cdab-btn:focus-visible,.cdab-send:focus-visible{outline:3px solid #1d56c0;outline-offset:2px}" +
    ".cdab-log{flex:1;overflow-y:auto;padding:16px 14px 8px;background:#f1f5fc;display:flex;flex-direction:column;gap:10px;overscroll-behavior:contain}" +
    ".cdab-m{max-width:88%;padding:10px 14px;border-radius:18px;word-wrap:break-word}" +
    ".cdab-bot{align-self:flex-start;background:#fff;border-bottom-left-radius:6px;box-shadow:0 2px 8px rgba(23,32,64,.06)}" +
    ".cdab-yo{align-self:flex-end;background:#0f3185;color:#fff;border-bottom-right-radius:6px}" +
    ".cdab-m ul{margin:6px 0 4px;padding-left:18px}.cdab-m li{margin:3px 0}.cdab-m b{font-weight:700}" +
    ".cdab-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}" +
    ".cdab-btn{all:unset;cursor:pointer;display:inline-flex;align-items:center;padding:8px 14px;border-radius:999px;font-weight:600;font-size:.9rem;background:#e6edfb;color:#0f3185;text-decoration:none}" +
    ".cdab-btn.f{background:#0f3185;color:#fff;box-shadow:inset 0 -2px 0 #d6a842}" +
    ".cdab-chips{display:flex;flex-wrap:wrap;gap:8px;align-self:stretch}" +
    ".cdab-chip{all:unset;cursor:pointer;padding:8px 13px;border-radius:999px;background:#fff;border:1.5px solid #d6a842;color:#0f3185;font-weight:600;font-size:.88rem}" +
    ".cdab-chip:hover,.cdab-btn:hover{filter:brightness(.96)}" +
    ".cdab-dots{display:inline-flex;gap:4px;padding:4px 0}.cdab-dots i{width:7px;height:7px;border-radius:50%;background:#b5b9c6;animation:cdab-b 1s infinite}" +
    ".cdab-dots i:nth-child(2){animation-delay:.15s}.cdab-dots i:nth-child(3){animation-delay:.3s}" +
    "@keyframes cdab-b{0%,60%,100%{transform:none;opacity:.5}30%{transform:translateY(-4px);opacity:1}}" +
    "@media (prefers-reduced-motion:reduce){.cdab-dots i{animation:none}}" +
    ".cdab-form{display:flex;flex-direction:column;gap:8px;margin-top:10px}" +
    ".cdab-form label{font-size:.82rem;font-weight:600;color:#5a6072;display:flex;flex-direction:column;gap:4px}" +
    ".cdab-form input,.cdab-form textarea{font:inherit;font-size:16px;color:#171a21;border:1.5px solid #e8eaf0;border-radius:12px;padding:9px 12px;background:#fff;width:100%}" +
    ".cdab-form textarea{min-height:76px;resize:vertical}" +
    ".cdab-foot{display:flex;gap:8px;padding:10px 12px;padding-bottom:max(10px,env(safe-area-inset-bottom,0px));border-top:1px solid #e8eaf0;background:#fff}" +
    ".cdab-in{flex:1;min-width:0;font:inherit;font-size:16px;color:#171a21;border:1.5px solid #e8eaf0;border-radius:999px;padding:11px 16px;background:#f6f7fb;outline:none}" +
    ".cdab-in:focus{border-color:#1d56c0;background:#fff}" +
    ".cdab-send{all:unset;cursor:pointer;width:46px;height:46px;border-radius:50%;background:linear-gradient(135deg,#7d5212,#e9c86e 45%,#b9852a);color:#06153d;display:grid;place-items:center;flex:none}" +
    ".cdab-send svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}" +
    ".cdab-note{text-align:center;font-size:.72rem;color:#8a8fa0;padding:0 12px 2px;background:#f1f5fc}";

  var wrap, log, input, abierto = false, iniciado = false, ultimoFoco = null;

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function bajar() { log.scrollTop = log.scrollHeight; }

  function construir() {
    if (wrap) return;
    var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
    wrap = el("div", "cdab-wrap"); wrap.hidden = true;
    wrap.setAttribute("role", "dialog"); wrap.setAttribute("aria-modal", "true"); wrap.setAttribute("aria-labelledby", "cdabT");
    wrap.innerHTML =
      '<div class="cdab-head"><div class="cdab-av" aria-hidden="true"><img src="/alfa.svg?v=1" alt="" width="40" height="40" style="width:92%;height:92%;display:block"></div><div class="cdab-tt"><b id="cdabT">' + NOMBRE + '</b><small>Asistente virtual de CDA</small></div>' +
      '<button class="cdab-x" type="button" aria-label="Cerrar asistente">×</button></div>' +
      '<div class="cdab-log" role="log" aria-live="polite"></div>' +
      '<div class="cdab-note">Soy un asistente automático: respondo con información pública de CDA.</div>' +
      '<form class="cdab-foot" autocomplete="off"><input class="cdab-in" type="text" maxlength="300" placeholder="Escribe tu pregunta…" aria-label="Escribe tu pregunta">' +
      '<button class="cdab-send" type="submit" aria-label="Enviar"><svg viewBox="0 0 24 24"><path d="M5 12h13M13 6l6 6-6 6"/></svg></button></form>';
    document.body.appendChild(wrap);
    log = wrap.querySelector(".cdab-log"); input = wrap.querySelector(".cdab-in");
    wrap.querySelector(".cdab-x").addEventListener("click", cerrar);
    wrap.querySelector(".cdab-foot").addEventListener("submit", function (e) {
      e.preventDefault(); var q = input.value.trim(); if (!q) { input.focus(); return; }
      input.value = ""; preguntar(q);
    });
    wrap.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.stopPropagation(); cerrar(); } });
  }

  function chips(lista) {
    var c = el("div", "cdab-chips");
    lista.forEach(function (t) {
      var b = el("button", "cdab-chip"); b.type = "button"; b.textContent = t.chip;
      b.addEventListener("click", function () { preguntar(t.chip, t); });
      c.appendChild(b);
    });
    log.appendChild(c); bajar();
  }
  function chipsInicio() { chips(TEMAS.filter(function (t) { return t.chip; })); }

  function boton(a) {
    var b;
    if (a.href) {
      b = el("a", "cdab-btn" + (a.fuerte ? " f" : "")); b.href = a.href;
      if (/^https?:/.test(a.href)) { b.target = "_blank"; b.rel = "noopener"; }
    } else {
      b = el("button", "cdab-btn" + (a.fuerte ? " f" : "")); b.type = "button";
      b.addEventListener("click", function () {
        if (a.form) return formulario(a.form, b.closest(".cdab-m"));
        if (a.ir) { cerrar(); location.hash = a.ir; return; }
        if (a.reg) { cerrar(); registrar(a.reg); }
      });
    }
    b.textContent = a.t;
    return b;
  }
  function registrar(nombre) {
    var bs = document.querySelectorAll(".regbtn"), hit = null;
    for (var i = 0; i < bs.length; i++) {
      var d = (bs[i].getAttribute("data-reg") || "") + (bs[i].getAttribute("data-evento") || "");
      if (d.indexOf(nombre) >= 0 && bs[i].offsetParent !== null) { hit = bs[i]; break; }
      if (d.indexOf(nombre) >= 0 && !hit) hit = bs[i];
    }
    if (hit) { setTimeout(function () { hit.click(); }, 60); }
    else location.hash = APP ? "calendario" : "horarios";
  }

  function bot(r, sinPausa) {
    var pensando = el("div", "cdab-m cdab-bot", '<span class="cdab-dots" aria-label="Escribiendo"><i></i><i></i><i></i></span>');
    log.appendChild(pensando); bajar();
    setTimeout(function () {
      pensando.remove();
      var m = el("div", "cdab-m cdab-bot", r.h);
      if (r.a && r.a.length) {
        var acts = el("div", "cdab-acts");
        var vistos = {};
        r.a.forEach(function (a) { a = acc(a); var key = a.href || a.t; if (vistos[key]) return; vistos[key] = 1; acts.appendChild(boton(a)); });
        m.appendChild(acts);
      }
      log.appendChild(m);
      if (r.chips) chipsInicio();
      else if (r.mas) chips([{ chip: r.mas.chip, r: r.mas.r, id: r.mas.id }]);
      bajar();
    }, sinPausa ? 0 : 200);
  }

  function preguntar(q, tema) {
    var yo = el("div", "cdab-m cdab-yo"); yo.textContent = q; log.appendChild(yo); bajar();
    var r = tema ? tema.r() : responder(q, ultimaPregunta);
    ultimaPregunta = (r && !tema) ? q : (tema ? (tema.chip || "") : "");
    if (!r) {
      r = { h: "Esa pregunta todavía no la sé responder 🙏 Si quieres, envíala a la iglesia y una persona del equipo de CDA te contesta. También puedes enviarnos un mensaje de texto al <b>" + TEL + "</b>.", a: [Object.assign({}, A.preguntar, { pre: q }), A.llamar], sinRespuesta: q };
      r.a[0].pre = q;
      ultimaSinRespuesta = q;
    }
    bot(r);
  }
  var ultimaSinRespuesta = "", ultimaPregunta = "";

  function formulario(tipo, cont) {
    if (cont.querySelector(".cdab-form")) return;
    var esP = tipo === "pregunta";
    var f = el("form", "cdab-form");
    f.innerHTML =
      '<label>Tu nombre' + (esP ? "" : " (opcional)") + '<input name="name" autocomplete="name" maxlength="120"' + (esP ? " required" : "") + "></label>" +
      (esP ? '<label>Teléfono o correo para responderte<input name="contact" autocomplete="email" maxlength="160" required></label>' : "") +
      "<label>" + (esP ? "Tu pregunta" : "¿Por qué podemos orar?") + '<textarea name="text" maxlength="3000" required></textarea></label>' +
      '<button class="cdab-btn f" type="submit">Enviar</button>';
    if (esP && ultimaSinRespuesta) f.elements.text.value = ultimaSinRespuesta;
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = f.elements.name.value.trim(), text = f.elements.text.value.trim(), contact = esP ? f.elements.contact.value.trim() : "";
      if (!text || (esP && (!name || !contact))) { (esP && !name ? f.elements.name : esP && !contact ? f.elements.contact : f.elements.text).focus(); return; }
      var body = { tipo: tipo, name: name, text: text + "\n\n(Enviado desde el asistente de la " + (APP ? "app" : "web") + ")", origen: "asistente-" + (APP ? "app" : "web") };
      if (esP) body.contact = contact;
      f.querySelector("button").disabled = true;
      var envio = CFG.hoja
        ? fetch(CFG.hoja, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) })
        : Promise.reject();
      envio.then(function () {
        f.remove(); ultimaSinRespuesta = "";
        bot({ h: esP ? "¡Gracias, " + escapar(name) + "! Recibimos tu pregunta y te respondemos pronto." : "¡Recibimos tu pedido! Estamos orando contigo 🙏" }, true);
      }, function () {
        f.querySelector("button").disabled = false;
        bot({ h: "No se pudo enviar. Revisa tu conexión o envíanos un mensaje de texto al <b>" + TEL + "</b>.", a: [A.llamar] }, true);
      });
    });
    cont.appendChild(f); bajar();
    (esP ? f.elements.name : f.elements.text).focus();
  }
  function escapar(s) { var d = document.createElement("div"); d.textContent = s; return d.innerHTML; }

  function abrir(q) {
    construir();
    if (!abierto) {
      ultimoFoco = document.activeElement;
      wrap.hidden = false; abierto = true;
      if (window.matchMedia("(max-width:600px)").matches) document.documentElement.style.overflow = "hidden";
    }
    if (!iniciado) {
      iniciado = true;
      bot({ h: saludoHora() + (primerNombre() ? ", " + escapar(primerNombre()) : "") + "! Bendiciones 👋 Soy <b>" + NOMBRE + "</b>, el asistente virtual de <b>CDA Casa del Alfarero</b>. Pregúntame lo que quieras: horarios, cómo llegar, cómo ofrendar, el culto en vivo y más.", chips: true }, true);
    }
    if (q) preguntar(q);
    setTimeout(function () { input.focus({ preventScroll: true }); }, 30);
  }
  function cerrar() {
    if (!wrap || !abierto) return;
    wrap.hidden = true; abierto = false;
    document.documentElement.style.overflow = "";
    if (ultimoFoco && ultimoFoco.focus) try { ultimoFoco.focus(); } catch (e) {}
  }

  function saludoHora() { var h = Math.floor(ahoraOrlando().min / 60); return h < 12 ? "¡Buenos días" : h < 19 ? "¡Buenas tardes" : "¡Buenas noches"; }
  function primerNombre() {
    try { var p = JSON.parse(localStorage.getItem("cda-perfil") || "null"); var n = p && p.fullName ? String(p.fullName).trim().split(/\s+/)[0] : ""; return n.length > 1 && n.length < 25 ? n : ""; } catch (e) { return ""; }
  }

  // Bienvenida cada vez que se abre la app: burbujita arriba, debajo del encabezado, para no tapar la foto de los pastores
  function bienvenida() {
    if (!APP || abierto) return;
    var hoy = ymd(ahoraOrlando().fecha);
    try { if (sessionStorage.getItem("cda-bienvenida-alfa")) return; sessionStorage.setItem("cda-bienvenida-alfa", hoy); } catch (e) {}
    var st = document.createElement("style");
    st.textContent = ".cdab-hi{position:fixed;z-index:8;right:max(16px,calc(50% - 224px));top:calc(78px + env(safe-area-inset-top,0px));bottom:auto;max-width:min(300px,calc(100vw - 32px));background:#fff;color:#06153d;border:1.5px solid #d6a842;border-radius:18px 6px 18px 18px;box-shadow:0 14px 36px rgba(23,32,64,.22);padding:14px 40px 14px 14px;display:flex;gap:10px;align-items:flex-start;font-family:var(--body,Inter,system-ui,sans-serif);font-size:.95rem;line-height:1.4;animation:cdab-in .35s ease-out}" +
      ".cdab-hi .cdab-av{width:36px;height:36px;font-size:.95rem}.cdab-hi b{font-family:var(--display,Montserrat,system-ui,sans-serif)}" +
      ".cdab-hi .si{all:unset;cursor:pointer;display:inline-block;margin-top:8px;background:#0f3185;color:#fff;font-weight:700;font-size:.85rem;padding:7px 14px;border-radius:999px}" +
      ".cdab-hi .no{all:unset;cursor:pointer;position:absolute;top:6px;right:8px;width:30px;height:30px;display:grid;place-items:center;border-radius:50%;color:#5a6072;font-size:20px}" +
      "@keyframes cdab-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}@media (prefers-reduced-motion:reduce){.cdab-hi{animation:none}}" +
      ".cdab-av{width:42px;height:42px;border-radius:50%;background:linear-gradient(135deg,#7d5212,#e9c86e 45%,#b9852a);color:#06153d;box-shadow:0 0 0 2px rgba(255,255,255,.35);display:grid;place-items:center;font-family:var(--display,Montserrat,system-ui,sans-serif);font-weight:900;flex:none}";
    document.head.appendChild(st);
    var n = primerNombre();
    var b = el("div", "cdab-hi");
    b.setAttribute("role", "status");
    b.innerHTML = '<div class="cdab-av" aria-hidden="true"><img src="/alfa.svg?v=1" alt="" width="40" height="40" style="width:92%;height:92%;display:block"></div><div>' + saludoHora() + (n ? ", " + escapar(n) : "") + '! Soy <b>' + NOMBRE + '</b>, el asistente virtual de CDA. ¿Te ayudo en algo?<br><button type="button" class="si">Hablemos</button></div><button type="button" class="no" aria-label="Cerrar saludo">×</button>';
    function quitar() { if (b.parentNode) b.remove(); }
    b.querySelector(".si").addEventListener("click", function () { quitar(); abrir(); });
    b.querySelector(".no").addEventListener("click", quitar);
    document.body.appendChild(b);
    setTimeout(quitar, 20000);
    document.addEventListener("click", function f(e) { if (!b.contains(e.target)) { quitar(); document.removeEventListener("click", f, true); } }, true);
  }
  function arrancar() { setTimeout(bienvenida, 1500); }
  if (document.readyState === "complete") arrancar(); else window.addEventListener("load", arrancar);

  window.CDABot = { abrir: abrir, cerrar: cerrar, responder: responder, temas: TEMAS };
})();
