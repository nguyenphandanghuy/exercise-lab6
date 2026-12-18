import 'dotenv/config';
import mongoose from 'mongoose';
import { app } from './app.js';

const port = Number(process.env.PORT ?? 4000);
const mongoUri = process.env.MONGODB_URI;

async function bootstrap() {
  if (mongoUri) {
    // Mongoose 8 không còn dùng useNewUrlParser / useUnifiedTopology hay callback
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');
  } else {
    console.warn('MONGODB_URI chưa được đặt — bỏ qua kết nối DB trong chế độ kiểm tra nhanh');
  }

  app.listen(port, () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}

bootstrap().catch((err: unknown) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});