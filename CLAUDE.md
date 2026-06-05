# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

像素待办 (Pixel Todo) — a pixel-style todo management app with four components: Spring Boot backend, Spring Cloud Gateway, Vue 2 web admin, and Android client. External dependencies: Oracle, Redis, Nacos (pre-installed at `192.168.153.128`).

**Current phase**: Phase 2 complete (smart input + search + sort). Phases 3–6 pending. See `pixel-todo-web/PROGRESS.md` for detailed progress tracking.

## Commands

### Backend (`pixel-todo-backend/`)
```bash
mvn clean package -DskipTests       # build (includes gateway submodule)
mvn spring-boot:run                  # run locally (needs Oracle/Redis/Nacos)
```

### Gateway (`pixel-todo-backend/pixel-todo-gateway/`)
```bash
cd pixel-todo-backend && mvn clean package -pl pixel-todo-gateway   # build gateway only
```

### Web Frontend (`pixel-todo-web/`)
```bash
npm install                          # install dependencies
npm run dev                          # dev server with hot reload (webpack-dev-server)
npm run build                        # production build → dist/
```

### Android (`pixel-todo-android/`)
```bash
./gradlew assembleDebug              # build debug APK
```

### Deploy Scripts (`scripts/`)
```bash
./deploy.sh <host> <user>            # full deploy: backend Docker image + frontend + DB init
./deploy-frontend.sh <host> <user>   # frontend-only deploy (build + scp dist/)
./start.sh                           # docker-compose up -d on server
./stop.sh                            # docker-compose down
./restart.sh                         # stop + start
./status.sh                          # check container status
```

### Docker (from project root)
```bash
docker-compose up -d                 # start backend + nginx
docker-compose logs -f               # tail logs
```

## Architecture

### Backend: Spring Boot 2.7.18 + MyBatis-Plus 3.5 + Oracle

Multi-module Maven project. Standard layered architecture under `com.pixel.todo`:

- **controller/** — REST controllers. **All use `@PostMapping`** (even for reads — e.g., `POST /api/todo/list`). Each controller has `@CrossOrigin(origins = "*")`. Responses wrapped in `ApiResponse<T>`.
  - `UserController` — login/register (returns `LoginResult` with user + token + menus), detail
  - `TodoController` — CRUD, list (with pagination/sort/keyword/categoryId/status params), toggle, upcoming
  - `CategoryController` — list, create, update, delete (per-user)
  - `TagController` — list, create, delete (per-user)
  - `MenuController` — list (returns visible menus for sidebar)
- **service/** — business logic. `UserService` uses BCrypt. `TodoService` handles soft-delete, pagination, keyword search, sort, tag sync (`syncTags`), and category filtering. `MenuService` seeds and returns menus. `CategoryService`/`TagService` are per-user CRUD.
- **mapper/** — MyBatis-Plus mappers extending `BaseMapper<T>`: `UserMapper`, `TodoMapper`, `CategoryMapper`, `TagMapper`, `TodoTagMapper`, `MenuMapper`
- **entity/** — `User` (PIXEL_USER), `Todo` (PIXEL_TODO), `Category` (PIXEL_CATEGORY), `Tag` (PIXEL_TAG), `TodoTag` (PIXEL_TODO_TAG — many-to-many join, composite PK), `Menu` (PIXEL_MENU). All use `@TableId(type = IdType.ASSIGN_ID)` for snowflake IDs and soft-delete via `isDeleted` field. `Todo` has `categoryId` (String) and `tags` (`@TableField(exist=false)`) for non-persistent tag list.
- **dto/** — `LoginRequest`, `RegisterRequest`, `CreateTodoRequest`, `CreateCategoryRequest`, `CreateTagRequest`, `LoginResult`, `ApiResponse<T>`
- **config/** — `SecurityConfig` (stateless JWT, permits `/api/user/register`, `/api/user/login`, `/swagger-ui/**`, `/v3/api-docs/**`, `/h2-console/**`, `OPTIONS/**`), `MybatisPlusConfig` (Oracle pagination, auto-fills createTime/updateTime), `RedisConfig`, `SwaggerConfig` (springdoc-openapi, not Springfox), `DatabaseInitializer` (see below)
- **security/** — `JwtAuthFilter` (extracts Bearer token, loads full `User` into SecurityContext principal), `JwtUtils` (token generation/validation via jjwt 0.9.1)
- **exception/** — `GlobalExceptionHandler`
- **repository/** — `TodoRepository` and `UserRepository` (currently empty stubs — unused)

**DatabaseInitializer** (`CommandLineRunner`): Creates PIXEL_MENU, PIXEL_CATEGORY, PIXEL_TAG, PIXEL_TODO_TAG tables on startup via JDBC. Also seeds 5 default menus and runs `ALTER TABLE` to add `category_id` column to PIXEL_TODO if needed. This means the app self-provisions its schema — the `scripts/init-database.sql` is for initial Oracle setup only.

Auth flow: `/api/user/login` or `/register` returns JWT + user + menus → client sends `Authorization: Bearer <token>` → `JwtAuthFilter` hydrates `User` into SecurityContext → controllers get current user via `SecurityContextHolder.getContext().getAuthentication().getPrincipal()`.

Config lives in Nacos (not local application.yml). `bootstrap.yml` points to Nacos at `192.168.153.128:8848` with Nacos discovery enabled. MyBatis-Plus uses Oracle dialect (`DbType.ORACLE`).

### Gateway: Spring Cloud Gateway (`pixel-todo-gateway/`)

Separate Maven module under `com.pixel.gateway`:
- Listens on port 8080 (configurable via `application.yml`)
- Uses Nacos service discovery for routing (`lb://pixel-todo-service`)
- Routes: `/api/**` → `lb://pixel-todo-service`
- CORS configured globally for `*` origins
- Dependencies: spring-cloud-starter-gateway, spring-cloud-starter-loadbalancer, nacos-discovery

### Web Frontend: Vue 2.7 + Element UI + Vuex + Vue Router + Webpack

Build toolchain: **Webpack** (not Vue CLI) — configured in `webpack.config.js` with vue-loader, babel-loader, css-loader/style-loader.

- `src/main.js` — mounts App with router + store
- `src/router.js` — 6 routes: `/login` (Login), `/` (Layout wrapper with children: `/todos`, `/smart-input`, `/calendar`, `/pomodoro`, `/habits`). Route guard: if not on `/login` and no stored token → redirect to `/login`; if on `/login` with stored token → redirect to `/todos`.
- `src/store.js` — Vuex with state: user, token, weather, todos, menus, categories, tags, selectedCategoryId. Getters: `pendingTodos` (isCompleted===0), `completedTodos` (isCompleted===1), `selectedCategoryName`. Login action stores `{user, token, menus}` to localStorage under key `pixelTodoUser`.
- `src/views/Layout.vue` — sidebar with dynamic menu rendering + weather widget + user dropdown
- `src/views/TodoList.vue` — main view with: category filter dropdown, "管理分组" dialog, tag display/creation, search with 400ms debounce, sort (createTime/priority/dueDate + asc/desc), chrono-node natural language date parsing from title input
- `src/views/placeholder/` — 4 placeholder views for planned Phases 3–5: CalendarView, SmartInput, Pomodoro, Habits
- `src/api/index.js` — Axios instance (`/api` base, 30s timeout). JWT interceptor reads from `localStorage.pixelTodoUser`. Response interceptor unwraps `response.data`. Exports: `todoApi`, `userApi`, `categoryApi`, `tagApi`, `menuApi`, `weatherApi`. Weather API calls open-meteo.com (free, no key) with hardcoded coords for 南京江宁.

**Important**: API requests use `POST` with `null` body and `params` for list queries (e.g., `axiosInstance.post('/todo/list', null, { params })`) to match the backend's all-POST convention.

Production build (`dist/`) served by nginx. The `pixel-todo-web/nginx.conf` proxies `/api/` → `host.docker.internal:8080` (for Docker Desktop). The root `nginx.conf` proxies to `pixel-todo-backend:8080` (for Linux Docker).

### Android: Java 8 + Retrofit 2.9 + OkHttp 4.11

Under `com.pixel.todo`:
- `api/RetrofitClient.java` — singleton, base URL `http://192.168.153.128:8080/`, OkHttp logging interceptor
- `api/ApiService.java` — Retrofit interface using `@POST`, `@GET`, `@PUT`, `@DELETE` annotations (**not** all-POST like the backend convention — Android uses standard REST verbs)
- `api/ApiResponse.java` — generic response wrapper matching backend
- `model/User.java`, `model/Todo.java` — data models
- `adapter/TodoAdapter.java` — RecyclerView adapter for todo list
- `utils/SharedPreferencesUtil.java` — stores token in SharedPreferences

Min SDK 24, target SDK 33, compile SDK 33.

### Infrastructure

- **Two nginx.conf files**: root-level (used by deploy scripts, proxies to `pixel-todo-backend:8080`) and `pixel-todo-web/nginx.conf` (proxies to `host.docker.internal:8080` for Docker Desktop)
- **Two docker-compose.yml**: root-level (references pre-built image from Docker Hub or local) and `pixel-todo-backend/deploy/docker-compose.yml`
- **Docker Compose** services: `pixel-todo-backend` (Java app on 8080) and `pixel-todo-web` (nginx:alpine on 80, mounts `pixel-todo-web/dist` and root `nginx.conf`)
- **Oracle, Redis, Nacos** run externally (not in Docker Compose)
- **fonts/** — pixel-style bitmap fonts (Zpix / PressStart2P variants)

### Key Design Patterns

- **Soft delete**: all entities use `isDeleted` field; all queries filter `isDeleted = 0`
- **All POST routing**: backend controllers use `@PostMapping` for all operations including reads (e.g., `POST /api/todo/list` instead of `GET /api/todos`). The Android client does NOT follow this convention — it uses standard REST verbs
- **API response envelope**: every response wrapped in `ApiResponse<T>` with `{ code: 200, message: "success", data: ... }`. Error responses have non-200 code
- **Token storage**: web stores `{user, token, menus}` JSON in `localStorage.pixelTodoUser`; Android stores token in SharedPreferences via `SharedPreferencesUtil`
- **Dynamic menus**: sidebar menu items come from `PIXEL_MENU` table, returned at login — not hardcoded in frontend
- **Database self-provisioning**: `DatabaseInitializer` creates/alters tables at startup, so the app is self-contained beyond the initial Oracle instance
- **Per-user data isolation**: categories and tags are scoped to `userId`; all queries include `userId` filter
