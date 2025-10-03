# The Last of Guss

Браузерная игра, где игроки соревнуются в тапах по гусю.

## Стек технологий

### Backend
- **NestJS** (TypeScript strict mode)
- **TypeORM** + **PostgreSQL**
- **JWT** (в cookie)
- **Redis** (кеширование списков раундов)
- **Jest** (unit-тесты логики начисления очков и ролей)
- Транзакции с pessimistic lock для защиты от race conditions 

### Frontend
- **React** + **TypeScript**
- **Vite**
- **React Router**
- **Axios**

## Требования

- Node.js 18+
- PostgreSQL 14+
- Redis 6+

## Установка и запуск

### 1. Установка зависимостей

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```


### 3. Конфигурация окружения

Backend (`.env`):
```env
PORT=3001
CORS_ORIGIN=http://localhost:5173

DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=guss

JWT_SECRET=change_me
ROUND_DURATION=60
COOLDOWN_DURATION=30

REDIS_HOST=127.0.0.1
REDIS_PORT=6379
```

Frontend (`.env`):
```env
VITE_API_URL=http://localhost:3001
```

### 4. Запуск

```bash
# Backend
cd backend
npm run start:dev


# Frontend
cd frontend
npm run dev
```

Приложение доступно на `http://localhost:5173`

### API Endpoints

#### Аутентификация
- `POST /auth/login` — логин/регистрация (JWT в cookie)
- `GET /me` — информация о текущем пользователе

#### Раунды
- `GET /rounds` — список раундов
- `POST /rounds` — создание раунда (только admin)
- `GET /rounds/:id` — детали раунда + победитель + мои очки
- `POST /rounds/:id/tap` — тап по гусю


## Тестирование

### Сценарии

1. **Логин админа:**
   - username: `admin`, password: любой
   - Должна появиться кнопка "Создать раунд"

2. **Логин Никиты:**
   - username: `Никита`, password: любой
   - Тапы работают, но очки = 0

3. **Создание раунда:**
   - Войти как admin → Создать раунд
   - Cooldown 30 сек → Активен 60 сек → Завершен
   - Таймер обновляется каждую секунду

4. **Тапы:**
   - Войти как обычный юзер
   - Зайти в активный раунд
   - Тапать — очки растут (1, 2, 3... 10-й=1, 11-й=10, 12-й=1...)


