import React, { useEffect, useState } from "react";
import { Bar, Pie } from "react-chartjs-2";
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement } from "chart.js";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement);

const EmailAnalytics = () => {
    const [stats, setStats] = useState({});

    useEffect(() => {
        fetch("http://localhost:5000/emails/stats")
            .then((res) => res.json())
            .then((data) => setStats(data))
            .catch((err) => console.error("Error al obtener estadísticas de correos:", err));
    }, []);

    const dataCorreos = {
        labels: ["Entregados", "Fallidos"],
        datasets: [
            {
                label: "Correos Enviados",
                data: [stats.entregados || 0, stats.fallidos || 0],
                backgroundColor: ["#4caf50", "#f44336"],
            },
        ],
    };

    const dataPlantillas = {
        labels: stats.plantillas ? stats.plantillas.map((p) => p.plantilla) : [],
        datasets: [
            {
                label: "Correos por Plantilla",
                data: stats.plantillas ? stats.plantillas.map((p) => p.cantidad) : [],
                backgroundColor: ["#ff9800", "#2196f3", "#9c27b0", "#8bc34a"],
            },
        ],
    };

    return (
        <div style={{ width: "800px", margin: "50px auto" }}>
            <h2>Estadísticas de Correos</h2>
            <Bar data={dataCorreos} />
            <h3 style={{ marginTop: "40px" }}>Correos por Tipo de Plantilla</h3>
            <Pie data={dataPlantillas} />
        </div>
    );
};

export default EmailAnalytics;
