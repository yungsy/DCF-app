import { useState } from "react";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
} from "chart.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

export default function App() {
  const [inputs, setInputs] = useState({
    revenue: 1000,
    growth: 8,
    margin: 18,
    tax: 25,
    reinvest: 40,
    wacc: 9,
    g: 3,
    debt: 500,
    shares: 100
  });

  const [result, setResult] = useState(null);

  const handleChange = (e) => {
    const v = e.target.value === "" ? "" : parseFloat(e.target.value);
    setInputs({ ...inputs, [e.target.name]: v });
  };

  const calculateDCF = () => {
    const years = 5;
    let revenue = inputs.revenue;
    let fcff = [];
    let revenues = [];
    for (let i = 0; i < years; i++) {
      revenue *= 1 + inputs.growth / 100;
      revenues.push(revenue);
      const ebit = revenue * (inputs.margin / 100);
      const nopat = ebit * (1 - inputs.tax / 100);
      fcff.push(nopat * (1 - inputs.reinvest / 100));
    }

    const terminalValue =
      (fcff[fcff.length - 1] * (1 + inputs.g / 100)) /
      ((inputs.wacc / 100) - (inputs.g / 100));

    const pvFCFF = fcff.map((f, i) => f / Math.pow(1 + inputs.wacc / 100, i + 1));
    const pvTV = terminalValue / Math.pow(1 + inputs.wacc / 100, years);

    const enterpriseValue = pvFCFF.reduce((a, b) => a + b, 0) + pvTV;
    const equityValue = enterpriseValue - inputs.debt;
    const pricePerShare = equityValue / inputs.shares;

    // Sensibilité WACC / g
    const waccVals = [8, 9, 10, 11];
    const gVals = [2, 2.5, 3, 3.5];
    const sensitivity = waccVals.map((w) =>
      gVals.map((g) => {
        const pvFCFF_sens = fcff.map(
          (f, i) => f / Math.pow(1 + w / 100, i + 1)
        );
        const pvTV_sens =
          ((fcff[fcff.length - 1] * (1 + g / 100)) / ((w / 100) - (g / 100))) /
          Math.pow(1 + w / 100, years);
        const ev_sens = pvFCFF_sens.reduce((a, b) => a + b, 0) + pvTV_sens;
        return ((ev_sens - inputs.debt) / inputs.shares).toFixed(2);
      })
    );

    setResult({
      pricePerShare: pricePerShare.toFixed(2),
      fcff,
      revenues,
      sensitivity,
      waccVals,
      gVals
    });
  };

  return (
    <div className="min-h-screen bg-gray-100 px-4 sm:px-6 py-8">
      <div className="max-w-5xl mx-auto">
        <header className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl sm:text-3xl font-extrabold">DCF Calculator</h1>
          <a
            href="https://vercel.com/new"
            target="_blank"
            className="text-sm underline text-gray-600 hover:text-gray-900"
          >
            Deploy on Vercel
          </a>
        </header>

        <div className="grid md:grid-cols-2 gap-6">
          <section className="bg-white rounded-2xl shadow p-4 sm:p-6">
            <h2 className="font-semibold text-lg mb-4">Inputs</h2>
            <div className="grid grid-cols-2 gap-3">
              {Object.entries(inputs).map(([key, val]) => (
                <label key={key} className="flex flex-col text-sm">
                  <span className="capitalize mb-1">{key}</span>
                  <input
                    type="number"
                    step="0.01"
                    name={key}
                    value={val}
                    onChange={handleChange}
                    className="border p-2 rounded-lg focus:outline-none focus:ring"
                  />
                </label>
              ))}
            </div>
            <button
              onClick={calculateDCF}
              className="mt-4 w-full sm:w-auto px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700"
            >
              Calculate
            </button>

            {result && (
              <div className="mt-4 text-lg">
                📈 Estimated Price/Share: <b>{result.pricePerShare} $</b>
              </div>
            )}
          </section>

          <section className="bg-white rounded-2xl shadow p-4 sm:p-6">
            <h2 className="font-semibold text-lg mb-4">FCFF Forecast</h2>
            {result ? (
              <Line
                data={{
                  labels: result.fcff.map((_, i) => `Year ${i + 1}`),
                  datasets: [
                    {
                      label: "FCFF ($M)",
                      data: result.fcff,
                      borderColor: "rgb(37, 99, 235)",
                      backgroundColor: "rgba(37, 99, 235, 0.4)",
                      fill: true,
                      tension: 0.25
                    }
                  ]
                }}
                options={{
                  plugins: {
                    legend: { display: true },
                    title: { display: false }
                  },
                  responsive: true,
                  maintainAspectRatio: false
                }}
                height={260}
              />
            ) : (
              <p className="text-gray-500">Enter inputs and click Calculate.</p>
            )}
          </section>
        </div>

        <section className="bg-white rounded-2xl shadow p-4 sm:p-6 mt-6">
          <h2 className="font-semibold text-lg mb-3">
            Sensitivity Table (Price/Share, $)
          </h2>
          {result ? (
            <div className="overflow-x-auto">
              <table className="table-auto border-collapse border w-full text-center text-sm">
                <thead>
                  <tr>
                    <th className="border p-2">WACC \ g</th>
                    {result.gVals.map((g) => (
                      <th key={g} className="border p-2">{g}%</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.waccVals.map((w, i) => (
                    <tr key={w}>
                      <td className="border p-2 font-medium">{w}%</td>
                      {result.sensitivity[i].map((val, j) => (
                        <td key={j} className="border p-2">{val}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-gray-500">Run a calculation to see sensitivity.</p>
          )}
        </section>

        <footer className="text-xs text-gray-500 mt-6">
          Built with React, Vite, Tailwind, and Chart.js
        </footer>
      </div>
    </div>
  );
}
