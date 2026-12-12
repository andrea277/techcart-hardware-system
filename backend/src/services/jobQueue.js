const nodemailer = require('nodemailer');
const Job = require('../models/Job');
const { emitEvent } = require('./socketService');

let workerInterval = null;

async function enqueueJob(type, payload) {
  const job = await Job.create({ type, payload, status: 'pending' });
  return job;
}

async function sendEmailIfConfigured(to, subject, text) {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return `Simulated email sent to ${to}: ${subject}`;
  }
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
  await transporter.sendMail({
    from: process.env.SMTP_USER,
    to,
    subject,
    text
  });
  return `SMTP email delivered to ${to}`;
}

async function processNextJob() {
  const job = await Job.findOneAndUpdate(
    { status: 'pending' },
    { $set: { status: 'processing' }, $inc: { attempts: 1 } },
    { sort: { createdAt: 1 }, new: true }
  );

  if (!job) {
    return null;
  }

  try {
    let resultMessage = '';
    if (job.type === 'ORDER_CONFIRMATION_EMAIL') {
      resultMessage = await sendEmailIfConfigured(
        job.payload.email,
        `TechCart Order ${job.payload.orderNumber} Confirmed`,
        `Your order ${job.payload.orderNumber} totaling $${job.payload.totalAmount} is now in the fulfillment queue.`
      );
      emitEvent(`user:${job.payload.userId}`, 'notification', {
        title: 'Order Receipt Processed',
        message: `Receipt generated for order ${job.payload.orderNumber}`,
        type: 'info'
      });
    } else if (job.type === 'LOW_STOCK_ALERT') {
      resultMessage = `Low stock alert dispatched for ${job.payload.sku} (${job.payload.stock} left)`;
      emitEvent('role:admin', 'notification', {
        title: 'Low Stock Warning',
        message: `${job.payload.name} (${job.payload.sku}) has only ${job.payload.stock} units remaining.`,
        type: 'warning'
      });
      emitEvent('role:vendor', 'notification', {
        title: 'Restock Required',
        message: `${job.payload.name} (${job.payload.sku}) stock dropped to ${job.payload.stock}.`,
        type: 'warning'
      });
    } else if (job.type === 'INVENTORY_REPORT') {
      resultMessage = `Inventory snapshot report generated at ${new Date().toISOString()}`;
    }

    job.status = 'completed';
    job.result = resultMessage;
    job.processedAt = new Date();
    await job.save();
    return job;
  } catch (error) {
    job.status = 'failed';
    job.result = error.message;
    await job.save();
    return job;
  }
}

function startWorker(intervalMs = 4000) {
  if (workerInterval) {
    return;
  }
  workerInterval = setInterval(() => {
    processNextJob().catch(() => {});
  }, intervalMs);
}

function stopWorker() {
  if (workerInterval) {
    clearInterval(workerInterval);
    workerInterval = null;
  }
}

module.exports = { enqueueJob, processNextJob, startWorker, stopWorker };