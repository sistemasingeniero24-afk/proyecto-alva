async function cargarAlarmas() {
    const res = await fetch("/alarmas/listar");
    if (!res.ok) {
        document.getElementById("listaAlarmas").innerHTML = "<li>No hay alarmas o no estás autenticado.</li>";
        return;
    }
    const alarmas = await res.json();
    const lista = document.getElementById("listaAlarmas");
    lista.innerHTML = "";

    alarmas.forEach(a => {
        const li = document.createElement("li");
        li.textContent = `${a.medicina} - ${a.fecha} ${a.hora}`;
        lista.appendChild(li);
    });

    // Revisar cada 20 segundos si hay alarma pendiente.
    // Reproducir solo una vez por alarma y limpiar la lista de activadas al cambiar de día.
    const triggered = new Set();
    let lastDate = new Date().toISOString().split("T")[0];

    setInterval(() => {
        const now = new Date();
        const horaActual = now.toTimeString().substring(0,5);
        const fechaActual = now.toISOString().split("T")[0];

        // Si cambió de día, reseteamos triggers para permitir nuevas reproducciones
        if (fechaActual !== lastDate) {
            triggered.clear();
            lastDate = fechaActual;
        }

        alarmas.forEach(a => {
            // Normalizar tiempo (hora puede incluir segundos, usamos HH:MM)
            const horaAlarma = (a.hora || '').substring(0,5);
            if (a.fecha === fechaActual && horaAlarma === horaActual) {
                // Evitar reproducir varias veces la misma alarma
                if (!triggered.has(a.id)) {
                    triggered.add(a.id);
                    const audio = document.getElementById("sonidoAlarma");
                    try {
                        // Reiniciar al inicio y reproducir
                        audio.currentTime = 0;
                        const p = audio.play();
                        if (p && typeof p.catch === 'function') p.catch(e => console.log("Reproducción automática bloqueada:", e));
                    } catch (e) {
                        console.log('Error al reproducir audio:', e);
                    }
                    // Detener el audio después de 1 segundo
                    setTimeout(() => {
                        try {
                            audio.pause();
                            audio.currentTime = 0;
                        } catch (e) { /* ignore */ }
                    }, 1000);
                    // No mostrar mensajes emergentes; solo reproducir sonido por 1s.
                }
            }
        });
    }, 20000);
}

window.addEventListener('load', cargarAlarmas);
