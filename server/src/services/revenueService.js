const db = require('../config/db');
const PDFDocument = require('pdfkit');

const revenueService = {
  daily: async (from, to) => {
    const sql = `
      SELECT DATE(paye_le) AS day, SUM(montant_total) AS total
      FROM payments
      WHERE statut = 'valide'
      AND paye_le IS NOT NULL
      AND DATE(paye_le) BETWEEN ? AND ?
      GROUP BY DATE(paye_le)
      ORDER BY DATE(paye_le) ASC
    `;

    const start = from || '2000-01-01';
    const end = to || '2100-12-31';
    const [rows] = await db.execute(sql, [start, end]);
    return rows;
  },

  monthly: async (year = new Date().getFullYear()) => {
    const sql = `
      SELECT DATE_FORMAT(paye_le, '%Y-%m') AS month, SUM(montant_total) AS total
      FROM payments
      WHERE statut = 'valide'
      AND paye_le IS NOT NULL
      AND YEAR(paye_le) = ?
      GROUP BY DATE_FORMAT(paye_le, '%Y-%m')
      ORDER BY DATE_FORMAT(paye_le, '%Y-%m') ASC
    `;

    const [rows] = await db.execute(sql, [year]);
    return rows;
  },

  today: async () => {
    const sql = `
      SELECT mode, SUM(montant_total) AS total
      FROM payments
      WHERE statut = 'valide'
      AND DATE(paye_le) = CURDATE()
      GROUP BY mode
      ORDER BY mode ASC
    `;

    const [rows] = await db.execute(sql);
    return rows;
  },

  export: async (query = {}) => {
    const from = query.from || '2000-01-01';
    const to = query.to || '2100-12-31';
    const format = (query.format || 'csv').toLowerCase();

    const rows = await revenueService.daily(from, to);

    if (format === 'csv') {
      const header = 'date,total\n';
      const body = rows.map((row) => `${row.day},${Number(row.total).toFixed(2)}`).join('\n');
      return {
        contentType: 'text/csv; charset=utf-8',
        disposition: `attachment; filename="revenue-${from}-${to}.csv"`,
        data: Buffer.from(header + body, 'utf8'),
      };
    }

    const doc = new PDFDocument();
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));

    doc.fontSize(18).text('Revenus restaurant', { align: 'center' });
    doc.moveDown();
    rows.forEach((row) => {
      doc.text(`${row.day}: ${Number(row.total).toFixed(2)} FCFA`);
    });

    doc.end();

    const pdf = await new Promise((resolve) => {
      doc.on('end', () => resolve(Buffer.concat(chunks)));
    });

    return {
      contentType: 'application/pdf',
      disposition: `attachment; filename="revenue-${from}-${to}.pdf"`,
      data: pdf,
    };
  },
};

module.exports = revenueService;
