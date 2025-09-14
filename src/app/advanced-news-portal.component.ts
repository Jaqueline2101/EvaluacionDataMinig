import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

interface Noticia {
  id: number;
  titulo: string;
  contenido: string;
  resumen?: string;
  imagen_url?: string;
  fecha_publicacion?: string;
  created_at?: string;
  updated_at?: string;
  autor_id?: number;
  categoria_id?: number;
  ubicacion_id?: number;
  estado?: string;
  vistas?: number;
  likes?: number;
  featured?: boolean;
  tags?: string;
  autor?: Autor;
  categoria?: Categoria;
  ubicacion?: Ubicacion;
}

interface Autor {
  id: number;
  nombre: string;
  email?: string;
  bio?: string;
  avatar_url?: string;
  cargo?: string;
  twitter?: string;
  linkedin?: string;
}

interface Categoria {
  id: number;
  nombre: string;
  descripcion?: string;
  color?: string;
  icono?: string;
  slug?: string;
}

interface Ubicacion {
  id: number;
  pais: string;
  ciudad?: string;
  region?: string;
  codigo_postal?: string;
  coordenadas?: string;
}

@Component({
  selector: 'app-advanced-news-portal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <!-- Header -->
      <header class="bg-white shadow-lg border-b-4 border-blue-600">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="flex flex-col md:flex-row justify-between items-center py-6 space-y-4 md:space-y-0">
            <div class="flex items-center space-x-4">
              <h1 class="text-3xl font-bold text-gray-900">
                <span class="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">Diarios</span>Perú
              </h1>
              <div class="hidden md:flex items-center text-sm text-gray-500">
                <span class="bg-green-100 text-green-800 px-2 py-1 rounded-full">En vivo</span>
              </div>
            </div>
            
            <!-- Filtros y controles -->
            <div class="flex flex-col sm:flex-row items-center space-y-2 sm:space-y-0 sm:space-x-4">
              <div class="relative">
                <input
                  type="text"
                  [(ngModel)]="terminoBusqueda"
                  (input)="filtrarNoticias()"
                  placeholder="Buscar noticias, autores, tags..."
                  class="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent w-72"
                >
                <svg class="absolute left-3 top-2.5 h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
                </svg>
              </div>
              
              <select 
                [(ngModel)]="categoriaSeleccionada" 
                (change)="filtrarNoticias()" 
                class="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 min-w-48"
              >
                <option value="">Todas las categorías</option>
                <option *ngFor="let cat of categorias" [value]="cat.id">{{cat.nombre}}</option>
              </select>

              <select 
                [(ngModel)]="ubicacionSeleccionada" 
                (change)="filtrarNoticias()" 
                class="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 min-w-40"
              >
                <option value="">Todas las ubicaciones</option>
                <option *ngFor="let ub of ubicaciones" [value]="ub.id">{{getUbicacionName(ub)}}</option>
              </select>

              <select 
                [(ngModel)]="ordenPor" 
                (change)="aplicarOrden()" 
                class="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 min-w-36"
              >
                <option value="fecha">Más recientes</option>
                <option value="vistas">Más vistas</option>
                <option value="likes">Más populares</option>
                <option value="titulo">A-Z</option>
              </select>
            </div>
          </div>

          <!-- Navegación de categorías -->
          <nav class="pb-4" *ngIf="categorias.length > 0">
            <div class="flex flex-wrap gap-2">
              <button 
                (click)="seleccionarCategoria('')"
                [class]="'px-4 py-2 rounded-full text-sm font-medium transition-all ' + (!categoriaSeleccionada ? 'bg-blue-600 text-white shadow-lg' : 'bg-gray-100 text-gray-700 hover:bg-gray-200')"
              >
                Todas ({{noticias.length}})
              </button>
              <button 
                *ngFor="let categoria of categorias" 
                (click)="seleccionarCategoria(categoria.id.toString())"
                [class]="'px-4 py-2 rounded-full text-sm font-medium transition-all flex items-center space-x-2 ' + (categoriaSeleccionada === categoria.id.toString() ? 'text-white shadow-lg' : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-200')"
                [style.background-color]="categoriaSeleccionada === categoria.id.toString() ? categoria.color || '#3b82f6' : ''"
              >
                <span *ngIf="categoria.icono" [innerHTML]="categoria.icono" class="w-4 h-4"></span>
                <span>{{categoria.nombre}}</span>
                <span class="bg-black bg-opacity-20 px-2 py-0.5 rounded-full text-xs">{{contarNoticiasPorCategoria(categoria.id)}}</span>
              </button>
            </div>
          </nav>
        </div>
      </header>

      <!-- Loading State -->
      <div *ngIf="loading" class="flex justify-center items-center py-20">
        <div class="relative">
          <div class="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600"></div>
          <div class="absolute inset-0 flex items-center justify-center">
            <div class="animate-pulse w-8 h-8 bg-blue-100 rounded-full"></div>
          </div>
        </div>
      </div>

      <!-- Error State -->
      <div *ngIf="error && !loading" class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div class="bg-red-50 border-l-4 border-red-400 p-4 rounded-lg">
          <div class="flex items-center">
            <svg class="w-6 h-6 text-red-400 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            <div>
              <p class="text-sm text-red-700 font-medium">{{error}}</p>
              <p class="text-xs text-red-600 mt-1">Verifica la conexión con Supabase y que las tablas existan</p>
            </div>
          </div>
          <div class="mt-4 flex space-x-2">
            <button 
              (click)="reintentar()" 
              class="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm transition-colors"
            >
              Reintentar
            </button>
          </div>
        </div>
      </div>

      <!-- Main Content -->
      <main *ngIf="!loading && !error" class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        <!-- Stats Dashboard -->
        <section class="mb-8">
          <div class="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div class="bg-white rounded-xl p-6 shadow-md border border-gray-100">
              <div class="flex items-center justify-between">
                <div>
                  <p class="text-sm text-gray-600">Total Noticias</p>
                  <p class="text-2xl font-bold text-gray-900">{{noticias.length}}</p>
                </div>
                <div class="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <svg class="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m4 4v10a2 2 0 01-2 2H7a2 2 0 01-2-2V7a2 2 0 012-2h3"></path>
                  </svg>
                </div>
              </div>
            </div>
            
            <div class="bg-white rounded-xl p-6 shadow-md border border-gray-100">
              <div class="flex items-center justify-between">
                <div>
                  <p class="text-sm text-gray-600">Autores</p>
                  <p class="text-2xl font-bold text-gray-900">{{autores.length}}</p>
                </div>
                <div class="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <svg class="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
                  </svg>
                </div>
              </div>
            </div>
            
            <div class="bg-white rounded-xl p-6 shadow-md border border-gray-100">
              <div class="flex items-center justify-between">
                <div>
                  <p class="text-sm text-gray-600">Categorías</p>
                  <p class="text-2xl font-bold text-gray-900">{{categorias.length}}</p>
                </div>
                <div class="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <svg class="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"></path>
                  </svg>
                </div>
              </div>
            </div>
            
            <div class="bg-white rounded-xl p-6 shadow-md border border-gray-100">
              <div class="flex items-center justify-between">
                <div>
                  <p class="text-sm text-gray-600">Ubicaciones</p>
                  <p class="text-2xl font-bold text-gray-900">{{ubicaciones.length}}</p>
                </div>
                <div class="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center">
                  <svg class="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path>
                  </svg>
                </div>
              </div>
            </div>

            <div class="bg-white rounded-xl p-6 shadow-md border border-gray-100">
              <div class="flex items-center justify-between">
                <div>
                  <p class="text-sm text-gray-600">Total Vistas</p>
                  <p class="text-2xl font-bold text-gray-900">{{getTotalVistas()}}</p>
                </div>
                <div class="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                  <svg class="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- Noticias Destacadas -->
        <section class="mb-12" *ngIf="noticiasDestacadas.length > 0">
          <div class="flex items-center justify-between mb-6">
            <h2 class="text-3xl font-bold text-gray-900">Noticias Destacadas</h2>
            <span class="text-sm text-gray-500">Últimas actualizaciones</span>
          </div>
          
          <div class="grid gap-8 lg:grid-cols-3">
            <!-- Noticia principal -->
            <div class="lg:col-span-2">
              <article class="group bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden transition-all duration-500 hover:shadow-2xl">
                <div class="aspect-w-16 aspect-h-9 bg-gray-200">
                  <img 
                    [src]="noticiasDestacadas[0].imagen_url || '/api/placeholder/800/400'" 
                    [alt]="noticiasDestacadas[0].titulo"
                    class="w-full h-64 object-cover group-hover:scale-105 transition-transform duration-500"
                    (error)="onImageError($event)"
                  >
                </div>
                <div class="p-8">
                  <div class="flex items-center justify-between mb-4">
                    <span class="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium text-white"
                          [style.background-color]="noticiasDestacadas[0].categoria?.color || '#3b82f6'">
                      {{getCategoriaName(noticiasDestacadas[0].categoria)}}
                    </span>
                    <span class="text-sm text-gray-500">{{formatearFecha(getFechaNoticia(noticiasDestacadas[0]))}}</span>
                  </div>
                  
                  <h3 class="text-2xl font-bold text-gray-900 mb-4 group-hover:text-blue-600 transition-colors">
                    {{noticiasDestacadas[0].titulo}}
                  </h3>
                  
                  <p class="text-gray-600 mb-6 line-clamp-3">
                    {{noticiasDestacadas[0].resumen || noticiasDestacadas[0].contenido}}
                  </p>
                  
                  <div class="flex items-center justify-between">
                    <div class="flex items-center space-x-3">
                      <img 
                        [src]="noticiasDestacadas[0].autor?.avatar_url || getDefaultAvatar(noticiasDestacadas[0].autor)" 
                        [alt]="getAutorName(noticiasDestacadas[0].autor)"
                        class="w-12 h-12 rounded-full object-cover"
                        (error)="onAvatarError($event)"
                      >
                      <div>
                        <p class="text-sm font-medium text-gray-900">{{getAutorName(noticiasDestacadas[0].autor)}}</p>
                        <p class="text-xs text-gray-500">{{noticiasDestacadas[0].autor?.cargo || 'Periodista'}} • {{getUbicacionName(noticiasDestacadas[0].ubicacion)}}</p>
                      </div>
                    </div>
                    <div class="flex items-center space-x-4 text-sm text-gray-500">
                      <div class="flex items-center space-x-1">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
                        </svg>
                        <span>{{noticiasDestacadas[0].vistas || 0}}</span>
                      </div>
                      <div class="flex items-center space-x-1">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"></path>
                        </svg>
                        <span>{{noticiasDestacadas[0].likes || 0}}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            </div>

            <!-- Noticias secundarias -->
            <div class="space-y-6">
              <article *ngFor="let noticia of noticiasDestacadas.slice(1, 4)" 
                       class="group bg-white rounded-xl shadow-lg hover:shadow-xl border border-gray-100 overflow-hidden transition-all duration-300">
                <div class="flex">
                  <div class="w-32 h-24 bg-gray-200 flex-shrink-0">
                    <img 
                      [src]="noticia.imagen_url || '/api/placeholder/150/100'" 
                      [alt]="noticia.titulo"
                      class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      (error)="onImageError($event)"
                    >
                  </div>
                  <div class="flex-1 p-4">
                    <div class="flex items-center justify-between mb-2">
                      <span class="text-xs px-2 py-1 rounded-full font-medium text-white"
                            [style.background-color]="noticia.categoria?.color || '#3b82f6'">
                        {{getCategoriaName(noticia.categoria)}}
                      </span>
                      <span class="text-xs text-gray-500">{{formatearFecha(getFechaNoticia(noticia))}}</span>
                    </div>
                    <h4 class="text-sm font-semibold text-gray-900 mb-2 line-clamp-2 group-hover:text-blue-600 transition-colors">
                      {{noticia.titulo}}
                    </h4>
                    <div class="flex items-center justify-between text-xs text-gray-500">
                      <span>{{getAutorName(noticia.autor)}}</span>
                      <div class="flex items-center space-x-2">
                        <span>👁 {{noticia.vistas || 0}}</span>
                        <span>❤️ {{noticia.likes || 0}}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        <!-- Controles de vista -->
        <section class="mb-6">
          <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
            <div>
              <h2 class="text-2xl font-bold text-gray-900">{{getFiltroPrincipal()}}</h2>
              <p class="text-gray-500 mt-1">{{noticiasFiltradas.length}} noticias encontradas</p>
            </div>
            
            <div class="flex items-center space-x-4">
              <div class="flex items-center space-x-2">
                <label class="text-sm text-gray-700">Vista:</label>
                <button 
                  (click)="cambiarVista('grid')"
                  [class]="'p-2 rounded-lg transition-colors ' + (tipoVista === 'grid' ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600 hover:bg-gray-200')"
                >
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"></path>
                  </svg>
                </button>
                <button 
                  (click)="cambiarVista('list')"
                  [class]="'p-2 rounded-lg transition-colors ' + (tipoVista === 'list' ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600 hover:bg-gray-200')"
                >
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 10h16M4 14h16M4 18h16"></path>
                  </svg>
                </button>
              </div>

              <div class="flex items-center space-x-2">
                <label for="porPagina" class="text-sm text-gray-700">Mostrar:</label>
                <select 
                  id="porPagina"
                  [(ngModel)]="noticiasPorPagina" 
                  (change)="aplicarPaginacion()"
                  class="border border-gray-300 rounded-lg px-3 py-1 text-sm focus:ring-2 focus:ring-blue-500"
                >
                  <option value="12">12</option>
                  <option value="24">24</option>
                  <option value="48">48</option>
                  <option value="100">100</option>
                  <option [value]="noticias.length">Todas</option>
                </select>
              </div>

              <button 
                (click)="limpiarFiltros()"
                *ngIf="tieneViltrosActivos()"
                class="px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors text-sm font-medium"
              >
                Limpiar filtros
              </button>
            </div>
          </div>
        </section>

        <!-- Grid de Noticias -->
        <section>
          <!-- Vista Grid -->
          <div *ngIf="tipoVista === 'grid'" class="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            <article *ngFor="let noticia of noticiasPaginadas" 
                     class="bg-white rounded-xl shadow-md hover:shadow-xl border border-gray-100 overflow-hidden transition-all duration-300 hover:transform hover:-translate-y-1">
              
              <div class="aspect-w-16 aspect-h-9 bg-gray-200">
                <img 
                  [src]="noticia.imagen_url || '/api/placeholder/400/200'" 
                  [alt]="noticia.titulo"
                  class="w-full h-48 object-cover hover:scale-105 transition-transform duration-300"
                  (error)="onImageError($event)"
                >
                <div class="absolute top-3 left-3">
                  <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium text-white"
                        [style.background-color]="noticia.categoria?.color || '#3b82f6'">
                    {{getCategoriaName(noticia.categoria)}}
                  </span>
                </div>
                <div class="absolute top-3 right-3" *ngIf="noticia.featured">
                  <span class="bg-yellow-400 text-yellow-900 px-2 py-1 rounded-full text-xs font-bold">
                    ⭐ Destacada
                  </span>
                </div>
              </div>

              <div class="p-5">
                <div class="flex items-center justify-between mb-3">
                  <time class="text-xs text-gray-500">{{formatearFecha(getFechaNoticia(noticia))}}</time>
                  <div class="flex items-center space-x-2 text-xs text-gray-500">
                    <span class="flex items-center space-x-1">
                      <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                      </svg>
                      <span>{{noticia.vistas || 0}}</span>
                    </span>
                    <span class="flex items-center space-x-1">
                      <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"></path>
                      </svg>
                      <span>{{noticia.likes || 0}}</span>
                    </span>
                  </div>
                </div>
                
                <h3 class="text-lg font-semibold text-gray-900 mb-2 line-clamp-2 hover:text-blue-600 transition-colors">
                  {{noticia.titulo}}
                </h3>
                
                <p class="text-gray-600 text-sm mb-4 line-clamp-3">
                  {{noticia.resumen || noticia.contenido}}
                </p>

                <div *ngIf="noticia.tags" class="mb-4">
                  <div class="flex flex-wrap gap-1">
                    <span *ngFor="let tag of getTags(noticia.tags)" 
                          class="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full hover:bg-gray-200 transition-colors cursor-pointer"
                          (click)="buscarTag(tag)">
                      #{{tag}}
                    </span>
                  </div>
                </div>
                
                <div class="flex items-center justify-between pt-3 border-t border-gray-100">
                  <div class="flex items-center space-x-2">
                    <img 
                      [src]="noticia.autor?.avatar_url || getDefaultAvatar(noticia.autor)" 
                      [alt]="getAutorName(noticia.autor)"
                      class="w-8 h-8 rounded-full object-cover"
                      (error)="onAvatarError($event)"
                    >
                    <div>
                      <p class="text-xs font-medium text-gray-700">{{getAutorName(noticia.autor)}}</p>
                      <p class="text-xs text-gray-500">{{getUbicacionName(noticia.ubicacion)}}</p>
                    </div>
                  </div>
                  
                  <button class="flex items-center space-x-1 text-blue-600 hover:text-blue-800 transition-colors text-sm">
                    <span>Leer más</span>
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
                    </svg>
                  </button>
                </div>
              </div>
            </article>
          </div>

          <!-- Vista Lista -->
          <div *ngIf="tipoVista === 'list'" class="space-y-6">
            <article *ngFor="let noticia of noticiasPaginadas" 
                     class="bg-white rounded-xl shadow-md hover:shadow-lg border border-gray-100 overflow-hidden transition-all duration-300">
              <div class="flex flex-col md:flex-row">
                <div class="md:w-80 h-48 md:h-auto bg-gray-200 flex-shrink-0">
                  <img 
                    [src]="noticia.imagen_url || '/api/placeholder/320/200'" 
                    [alt]="noticia.titulo"
                    class="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    (error)="onImageError($event)"
                  >
                </div>
                <div class="flex-1 p-6">
                  <div class="flex items-center justify-between mb-4">
                    <div class="flex items-center space-x-3">
                      <span class="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium text-white"
                            [style.background-color]="noticia.categoria?.color || '#3b82f6'">
                        {{getCategoriaName(noticia.categoria)}}
                      </span>
                      <span *ngIf="noticia.featured" class="bg-yellow-400 text-yellow-900 px-2 py-1 rounded-full text-xs font-bold">
                        ⭐ Destacada
                      </span>
                    </div>
                    <div class="flex items-center space-x-4 text-sm text-gray-500">
                      <span>{{formatearFecha(getFechaNoticia(noticia))}}</span>
                      <span class="flex items-center space-x-1">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                        </svg>
                        <span>{{noticia.vistas || 0}}</span>
                      </span>
                      <span class="flex items-center space-x-1">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"></path>
                        </svg>
                        <span>{{noticia.likes || 0}}</span>
                      </span>
                    </div>
                  </div>
                  
                  <h3 class="text-xl font-bold text-gray-900 mb-3 hover:text-blue-600 transition-colors line-clamp-2">
                    {{noticia.titulo}}
                  </h3>
                  
                  <p class="text-gray-600 mb-4 line-clamp-3">
                    {{noticia.resumen || noticia.contenido}}
                  </p>

                  <div *ngIf="noticia.tags" class="mb-4">
                    <div class="flex flex-wrap gap-1">
                      <span *ngFor="let tag of getTags(noticia.tags)" 
                            class="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full hover:bg-gray-200 transition-colors cursor-pointer"
                            (click)="buscarTag(tag)">
                        #{{tag}}
                      </span>
                    </div>
                  </div>
                  
                  <div class="flex items-center justify-between pt-4 border-t border-gray-100">
                    <div class="flex items-center space-x-3">
                      <img 
                        [src]="noticia.autor?.avatar_url || getDefaultAvatar(noticia.autor)" 
                        [alt]="getAutorName(noticia.autor)"
                        class="w-10 h-10 rounded-full object-cover"
                        (error)="onAvatarError($event)"
                      >
                      <div>
                        <p class="text-sm font-medium text-gray-900">{{getAutorName(noticia.autor)}}</p>
                        <p class="text-xs text-gray-500">{{noticia.autor?.cargo || 'Periodista'}} • {{getUbicacionName(noticia.ubicacion)}}</p>
                      </div>
                    </div>
                    
                    <button class="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors text-sm">
                      <span>Leer noticia completa</span>
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </article>
          </div>
          
          <!-- Empty State - Sin noticias -->
          <div *ngIf="noticiasFiltradas.length === 0 && noticias.length === 0" class="text-center py-16">
            <div class="w-24 h-24 mx-auto bg-gray-100 rounded-full flex items-center justify-center mb-6">
              <svg class="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m4 4v10a2 2 0 01-2 2H7a2 2 0 01-2-2V7a2 2 0 012-2h3"></path>
              </svg>
            </div>
            <h3 class="text-xl font-medium text-gray-900 mb-2">No hay noticias disponibles</h3>
            <p class="text-gray-500 max-w-md mx-auto mb-4">No se encontraron noticias en la base de datos. Verifica la conexión o contacta al administrador.</p>
          </div>
          
          <!-- Empty State - Sin resultados de búsqueda -->
          <div *ngIf="noticiasFiltradas.length === 0 && noticias.length > 0" class="text-center py-16">
            <div class="w-24 h-24 mx-auto bg-gray-100 rounded-full flex items-center justify-center mb-6">
              <svg class="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
              </svg>
            </div>
            <h3 class="text-xl font-medium text-gray-900 mb-2">No se encontraron noticias</h3>
            <p class="text-gray-500 max-w-md mx-auto">No hay noticias que coincidan con los filtros aplicados. Intenta ajustar tus criterios de búsqueda.</p>
            <button (click)="limpiarFiltros()" class="mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors">
              Limpiar filtros
            </button>
          </div>

          <!-- Paginación -->
          <div *ngIf="noticiasFiltradas.length > 0 && totalPaginas > 1" class="mt-12 flex justify-center">
            <nav class="flex items-center space-x-2">
              <button 
                (click)="cambiarPagina(paginaActual - 1)"
                [disabled]="paginaActual === 1"
                class="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 hover:text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Anterior
              </button>
              
              <button 
                *ngFor="let pagina of getPaginasVisibles()"
                (click)="cambiarPagina(pagina)"
                [class]="'px-3 py-2 text-sm font-medium rounded-lg transition-colors ' + (pagina === paginaActual ? 'bg-blue-600 text-white' : 'text-gray-500 bg-white border border-gray-300 hover:bg-gray-50 hover:text-gray-700')"
              >
                {{pagina}}
              </button>
              
              <button 
                (click)="cambiarPagina(paginaActual + 1)"
                [disabled]="paginaActual === totalPaginas"
                class="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 hover:text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Siguiente
              </button>
            </nav>
          </div>
        </section>

        <!-- Sidebar con información adicional -->
        <aside class="mt-16 grid md:grid-cols-3 gap-8">
          <!-- Top Autores -->
          <div class="bg-white rounded-xl shadow-lg p-6">
            <h3 class="text-lg font-bold text-gray-900 mb-4 flex items-center">
              <svg class="w-5 h-5 text-blue-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
              </svg>
              Autores Destacados
            </h3>
            <div class="space-y-4">
              <div *ngFor="let autor of getTopAutores()" class="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                <img 
                  [src]="autor.avatar_url || getDefaultAvatar(autor)" 
                  [alt]="autor.nombre"
                  class="w-12 h-12 rounded-full object-cover"
                  (error)="onAvatarError($event)"
                >
                <div class="flex-1">
                  <p class="text-sm font-medium text-gray-900">{{autor.nombre}}</p>
                  <p class="text-xs text-gray-500">{{autor.cargo || 'Periodista'}}</p>
                  <p class="text-xs text-blue-600">{{getNoticiasAutor(autor.id)}} noticias</p>
                </div>
              </div>
            </div>
          </div>

          <!-- Top Categorías -->
          <div class="bg-white rounded-xl shadow-lg p-6">
            <h3 class="text-lg font-bold text-gray-900 mb-4 flex items-center">
              <svg class="w-5 h-5 text-purple-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"></path>
              </svg>
              Categorías Populares
            </h3>
            <div class="space-y-3">
              <div *ngFor="let categoria of categorias.slice(0, 6)" 
                   class="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
                   (click)="seleccionarCategoria(categoria.id.toString())">
                <div class="flex items-center space-x-3">
                  <div class="w-4 h-4 rounded-full" [style.background-color]="categoria.color || '#3b82f6'"></div>
                  <span class="text-sm font-medium text-gray-900">{{categoria.nombre}}</span>
                </div>
                <span class="text-xs bg-gray-200 text-gray-600 px-2 py-1 rounded-full">
                  {{contarNoticiasPorCategoria(categoria.id)}}
                </span>
              </div>
            </div>
          </div>

          <!-- Noticias más vistas -->
          <div class="bg-white rounded-xl shadow-lg p-6">
            <h3 class="text-lg font-bold text-gray-900 mb-4 flex items-center">
              <svg class="w-5 h-5 text-orange-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
              </svg>
              Más Vistas
            </h3>
            <div class="space-y-4">
              <div *ngFor="let noticia of getNoticiasMasVistas(); let i = index" 
                   class="flex space-x-3 p-2 hover:bg-gray-50 rounded-lg transition-colors cursor-pointer">
                <span class="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-bold">
                  {{i + 1}}
                </span>
                <div class="flex-1">
                  <h4 class="text-sm font-medium text-gray-900 line-clamp-2">{{noticia.titulo}}</h4>
                  <div class="flex items-center space-x-2 mt-1 text-xs text-gray-500">
                    <span>👁 {{noticia.vistas || 0}}</span>
                    <span>•</span>
                    <span>{{formatearFecha(getFechaNoticia(noticia))}}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </main>

      <!-- Footer -->
      <footer class="bg-gray-900 text-white mt-20">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div class="grid md:grid-cols-4 gap-8">
            <div class="md:col-span-2">
              <h3 class="text-2xl font-bold mb-4">DiarioPerú</h3>
              <p class="text-gray-300 mb-4">Tu plataforma integral de noticias del Perú. Información confiable, actualizada y de calidad.</p>
              <div class="flex space-x-4">
                <a href="#" class="text-gray-400 hover:text-white transition-colors">
                  <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M24 4.557c-.883.392-1.832.656-2.828.775 1.017-.609 1.798-1.574 2.165-2.724-.951.564-2.005.974-3.127 1.195-.897-.957-2.178-1.555-3.594-1.555-3.179 0-5.515 2.966-4.797 6.045-4.091-.205-7.719-2.165-10.148-5.144-1.29 2.213-.669 5.108 1.523 6.574-.806-.026-1.566-.247-2.229-.616-.054 2.281 1.581 4.415 3.949 4.89-.693.188-1.452.232-2.224.084.626 1.956 2.444 3.379 4.6 3.419-2.07 1.623-4.678 2.348-7.29 2.04 2.179 1.397 4.768 2.212 7.548 2.212 9.142 0 14.307-7.721 13.995-14.646.962-.695 1.797-1.562 2.457-2.549z"/>
                  </svg>
                </a>
                <a href="#" class="text-gray-400 hover:text-white transition-colors">
                  <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M22.46 6c-.77.35-1.6.58-2.46.69.88-.53 1.56-1.37 1.88-2.38-.83.5-1.75.85-2.72 1.05C18.37 4.5 17.26 4 16 4c-2.35 0-4.27 1.92-4.27 4.29 0 .34.04.67.11.98C8.28 9.09 5.11 7.38 3 4.79c-.37.63-.58 1.37-.58 2.15 0 1.49.75 2.81 1.91 3.56-.71 0-1.37-.2-1.95-.5v.03c0 2.08 1.48 3.82 3.44 4.21a4.22 4.22 0 0 1-1.93.07 4.28 4.28 0 0 0 4 2.98 8.521 8.521 0 0 1-5.33 1.84c-.34 0-.68-.02-1.02-.06C3.44 20.29 5.7 21 8.12 21 16 21 20.33 14.46 20.33 8.79c0-.19 0-.37-.01-.56.84-.6 1.56-1.36 2.14-2.23z"/>
                  </svg>
                </a>
                <a href="#" class="text-gray-400 hover:text-white transition-colors">
                  <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.174-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.688 0 1.029-.653 2.567-.992 3.992-.285 1.193.6 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.097.118.112.222.082.343-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.402.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.357-.629-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146C9.57 23.812 10.763 24.009 12.017 24.009c6.624 0 11.99-5.367 11.99-11.988C24.007 5.367 18.641.001.012.001z"/>
                  </svg>
                </a>
              </div>
            </div>
            <div>
              <h4 class="text-lg font-semibold mb-4">Categorías</h4>
              <ul class="space-y-2">
                <li *ngFor="let categoria of categorias.slice(0, 5)">
                  <a href="#" class="text-gray-400 hover:text-white transition-colors text-sm">{{categoria.nombre}}</a>
                </li>
              </ul>
            </div>
            <div>
              <h4 class="text-lg font-semibold mb-4">Contacto</h4>
              <ul class="space-y-2 text-sm text-gray-400">
                <li>Email: infodiariosperu.com</li>
                <li>Teléfono: +51 1 234-5678</li>
                <li>Dirección: Lima, Perú</li>
              </ul>
            </div>
          </div>
          <div class="border-t border-gray-800 mt-8 pt-8 text-center">
            <p class="text-gray-400 text-sm">&copy; 2024 DiarioPerú. Todos los derechos reservados. | Desarrollado con ❤️ en Perú</p>
          </div>
        </div>
      </footer>
    </div>
  `,
  styles: [`
    .line-clamp-2 {
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .line-clamp-3 {
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .aspect-w-16 {
      position: relative;
      padding-bottom: 56.25%;
    }
    .aspect-w-16 > * {
      position: absolute;
      height: 100%;
      width: 100%;
      top: 0;
      right: 0;
      bottom: 0;
      left: 0;
    }
  `]
})
export class AdvancedNewsPortalComponent implements OnInit {
  private supabase: SupabaseClient;
  
  // Datos principales
  noticias: Noticia[] = [];
  noticiasFiltradas: Noticia[] = [];
  noticiasPaginadas: Noticia[] = [];
  noticiasDestacadas: Noticia[] = [];
  autores: Autor[] = [];
  categorias: Categoria[] = [];
  ubicaciones: Ubicacion[] = [];
  
  // Estados y filtros
  loading: boolean = true;
  error: string = '';
  terminoBusqueda: string = '';
  categoriaSeleccionada: string = '';
  ubicacionSeleccionada: string = '';
  ordenPor: string = 'fecha';
  tipoVista: string = 'grid';
  
  // Paginación
  paginaActual: number = 1;
  noticiasPorPagina: number = 12;
  totalPaginas: number = 0;

  constructor() {
    const supabaseUrl = 'https://btecwnnkbynvlklqtxcx.supabase.co';
    const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ0ZWN3bm5rYnludmxrbHF0eGN4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTc2NDA0OTQsImV4cCI6MjA3MzIxNjQ5NH0.PKRlCpY1ko7zLDvU1q4pK4Jd9I9YKs89GjDIqah4b-Q';
    this.supabase = createClient(supabaseUrl, supabaseKey);
  }

  async ngOnInit() {
    await this.cargarDatos();
  }

  async cargarDatos() {
    try {
      this.loading = true;
      this.error = '';

      // Cargar todas las noticias sin límite
      const [noticiasResult, autoresResult, categoriasResult, ubicacionesResult] = await Promise.allSettled([
        this.cargarNoticias(),
        this.cargarAutores(),
        this.cargarCategorias(),
        this.cargarUbicaciones()
      ]);

      this.noticias = noticiasResult.status === 'fulfilled' ? noticiasResult.value : [];
      this.autores = autoresResult.status === 'fulfilled' ? autoresResult.value : [];
      this.categorias = categoriasResult.status === 'fulfilled' ? categoriasResult.value : [];
      this.ubicaciones = ubicacionesResult.status === 'fulfilled' ? ubicacionesResult.value : [];

      this.asociarRelaciones();
      this.aplicarOrden();
      this.configurarDatosDerivados();

    } catch (error: any) {
      this.error = 'Error al cargar los datos: ' + (error.message || 'Error de conexión');
      console.error('Error en cargarDatos:', error);
    } finally {
      this.loading = false;
    }
  }

  private async cargarNoticias(): Promise<Noticia[]> {
    try {
      // Cargar TODAS las noticias sin límite
      let response = await this.supabase
        .from('noticias')
        .select('*')
        .order('created_at', { ascending: false });

      if (response.error && response.error.message.includes('created_at')) {
        response = await this.supabase
          .from('noticias')
          .select('*')
          .order('fecha_publicacion', { ascending: false });
      }

      if (response.error && response.error.message.includes('fecha_publicacion')) {
        response = await this.supabase.from('noticias').select('*');
      }

      if (response.error) throw response.error;
      return response.data || [];
    } catch (error) {
      console.warn('Error cargando noticias:', error);
      return [];
    }
  }

  private async cargarAutores(): Promise<Autor[]> {
    try {
      const { data, error } = await this.supabase.from('autores').select('*');
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.warn('Error cargando autores:', error);
      return [];
    }
  }

  private async cargarCategorias(): Promise<Categoria[]> {
    try {
      const { data, error } = await this.supabase.from('categorias').select('*');
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.warn('Error cargando categorías:', error);
      return [];
    }
  }

  private async cargarUbicaciones(): Promise<Ubicacion[]> {
    try {
      const { data, error } = await this.supabase.from('ubicaciones').select('*');
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.warn('Error cargando ubicaciones:', error);
      return [];
    }
  }

  private asociarRelaciones() {
    this.noticias.forEach(noticia => {
      if (noticia.autor_id && this.autores.length > 0) {
        noticia.autor = this.autores.find(a => a.id === noticia.autor_id);
      }
      if (noticia.categoria_id && this.categorias.length > 0) {
        noticia.categoria = this.categorias.find(c => c.id === noticia.categoria_id);
      }
      if (noticia.ubicacion_id && this.ubicaciones.length > 0) {
        noticia.ubicacion = this.ubicaciones.find(u => u.id === noticia.ubicacion_id);
      }
    });
  }

  private configurarDatosDerivados() {
    this.noticiasFiltradas = [...this.noticias];
    this.noticiasDestacadas = this.noticias
      .filter(n => n.featured || n.vistas && n.vistas > 1000)
      .slice(0, 6);
    
    if (this.noticiasDestacadas.length < 6) {
      this.noticiasDestacadas = this.noticias.slice(0, 6);
    }

    this.aplicarPaginacion();
  }

  // Filtros y búsqueda
  filtrarNoticias() {
    let resultado = [...this.noticias];

    // Filtrar por término de búsqueda
    if (this.terminoBusqueda.trim()) {
      const termino = this.terminoBusqueda.toLowerCase();
      resultado = resultado.filter(noticia => {
        const titulo = noticia.titulo?.toLowerCase() || '';
        const contenido = noticia.contenido?.toLowerCase() || '';
        const resumen = noticia.resumen?.toLowerCase() || '';
        const autorNombre = noticia.autor?.nombre?.toLowerCase() || '';
        const categoriaNombre = noticia.categoria?.nombre?.toLowerCase() || '';
        const tags = noticia.tags?.toLowerCase() || '';
        
        return titulo.includes(termino) || 
               contenido.includes(termino) || 
               resumen.includes(termino) ||
               autorNombre.includes(termino) || 
               categoriaNombre.includes(termino) ||
               tags.includes(termino);
      });
    }

    // Filtrar por categoría
    if (this.categoriaSeleccionada) {
      const categoriaId = parseInt(this.categoriaSeleccionada);
      resultado = resultado.filter(noticia => noticia.categoria_id === categoriaId);
    }

    // Filtrar por ubicación
    if (this.ubicacionSeleccionada) {
      const ubicacionId = parseInt(this.ubicacionSeleccionada);
      resultado = resultado.filter(noticia => noticia.ubicacion_id === ubicacionId);
    }

    this.noticiasFiltradas = resultado;
    this.paginaActual = 1;
    this.aplicarPaginacion();
  }

  // Ordenamiento
  aplicarOrden() {
    switch (this.ordenPor) {
      case 'fecha':
        this.noticiasFiltradas.sort((a, b) => {
          const fechaA = new Date(this.getFechaNoticia(a)).getTime();
          const fechaB = new Date(this.getFechaNoticia(b)).getTime();
          return fechaB - fechaA;
        });
        break;
      case 'vistas':
        this.noticiasFiltradas.sort((a, b) => (b.vistas || 0) - (a.vistas || 0));
        break;
      case 'likes':
        this.noticiasFiltradas.sort((a, b) => (b.likes || 0) - (a.likes || 0));
        break;
      case 'titulo':
        this.noticiasFiltradas.sort((a, b) => a.titulo.localeCompare(b.titulo));
        break;
    }
    this.aplicarPaginacion();
  }

  // Paginación
  aplicarPaginacion() {
    this.totalPaginas = Math.ceil(this.noticiasFiltradas.length / this.noticiasPorPagina);
    const inicio = (this.paginaActual - 1) * this.noticiasPorPagina;
    const fin = inicio + this.noticiasPorPagina;
    this.noticiasPaginadas = this.noticiasFiltradas.slice(inicio, fin);
  }

  cambiarPagina(pagina: number) {
    if (pagina >= 1 && pagina <= this.totalPaginas) {
      this.paginaActual = pagina;
      this.aplicarPaginacion();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  getPaginasVisibles(): number[] {
    const rango = 5;
    const inicio = Math.max(1, this.paginaActual - Math.floor(rango / 2));
    const fin = Math.min(this.totalPaginas, inicio + rango - 1);
    
    const paginas = [];
    for (let i = inicio; i <= fin; i++) {
      paginas.push(i);
    }
    return paginas;
  }

  // Funciones de utilidad
  seleccionarCategoria(categoriaId: string) {
    this.categoriaSeleccionada = categoriaId;
    this.filtrarNoticias();
  }

  cambiarVista(vista: string) {
    this.tipoVista = vista;
  }

  limpiarFiltros() {
    this.terminoBusqueda = '';
    this.categoriaSeleccionada = '';
    this.ubicacionSeleccionada = '';
    this.ordenPor = 'fecha';
    this.filtrarNoticias();
  }

  tieneViltrosActivos(): boolean {
    return !!(this.terminoBusqueda || this.categoriaSeleccionada || this.ubicacionSeleccionada);
  }

  buscarTag(tag: string) {
    this.terminoBusqueda = tag;
    this.filtrarNoticias();
  }

  reintentar() {
    this.error = '';
    this.cargarDatos();
  }

  // Funciones para obtener datos específicos
  contarNoticiasPorCategoria(categoriaId: number): number {
    return this.noticias.filter(n => n.categoria_id === categoriaId).length;
  }

  getTotalVistas(): number {
    return this.noticias.reduce((total, noticia) => total + (noticia.vistas || 0), 0);
  }

  getTopAutores(): Autor[] {
    const autoresConConteo = this.autores.map(autor => ({
      ...autor,
      conteoNoticias: this.noticias.filter(n => n.autor_id === autor.id).length
    }));
    
    return autoresConConteo
      .filter(autor => autor.conteoNoticias > 0)
      .sort((a, b) => b.conteoNoticias - a.conteoNoticias)
      .slice(0, 5);
  }

  getNoticiasAutor(autorId: number): number {
    return this.noticias.filter(n => n.autor_id === autorId).length;
  }

  getNoticiasMasVistas(): Noticia[] {
    return [...this.noticias]
      .filter(n => n.vistas && n.vistas > 0)
      .sort((a, b) => (b.vistas || 0) - (a.vistas || 0))
      .slice(0, 5);
  }

  getTags(tags: string): string[] {
    if (!tags) return [];
    return tags.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);
  }

  getFiltroPrincipal(): string {
    if (this.terminoBusqueda.trim()) {
      return `Resultados para: "${this.terminoBusqueda}"`;
    }
    if (this.categoriaSeleccionada) {
      const categoria = this.categorias.find(c => c.id === parseInt(this.categoriaSeleccionada));
      return categoria ? `Categoría: ${categoria.nombre}` : 'Categoría seleccionada';
    }
    if (this.ubicacionSeleccionada) {
      const ubicacion = this.ubicaciones.find(u => u.id === parseInt(this.ubicacionSeleccionada));
      return ubicacion ? `Ubicación: ${this.getUbicacionName(ubicacion)}` : 'Ubicación seleccionada';
    }
    return 'Todas las Noticias';
  }

  getFechaNoticia(noticia: Noticia): string {
    return noticia.fecha_publicacion || noticia.created_at || noticia.updated_at || new Date().toISOString();
  }

  getAutorName(autor?: Autor): string {
    return autor?.nombre || 'Autor desconocido';
  }

  getAutorInitial(autor?: Autor): string {
    const nombre = autor?.nombre;
    return nombre && nombre.length > 0 ? nombre.charAt(0).toUpperCase() : 'U';
  }

  getCategoriaName(categoria?: Categoria): string {
    return categoria?.nombre || 'Sin categoría';
  }

  getUbicacionName(ubicacion?: Ubicacion): string {
    if (!ubicacion) return 'Perú';
    if (ubicacion.ciudad && ubicacion.region) {
      return `${ubicacion.ciudad}, ${ubicacion.region}`;
    }
    if (ubicacion.ciudad) {
      return `${ubicacion.ciudad}, ${ubicacion.pais}`;
    }
    return ubicacion.pais;
  }

  getDefaultAvatar(autor?: Autor): string {
    const inicial = this.getAutorInitial(autor);
    return `https://ui-avatars.com/api/?name=${inicial}&background=3b82f6&color=ffffff&size=128`;
  }

  formatearFecha(fecha: string): string {
    try {
      const fechaObj = new Date(fecha);
      if (isNaN(fechaObj.getTime())) {
        return 'Fecha inválida';
      }

      const ahora = new Date();
      const diferencia = ahora.getTime() - fechaObj.getTime();
      const minutosDiferencia = Math.floor(diferencia / (1000 * 60));
      const horasDiferencia = Math.floor(diferencia / (1000 * 3600));
      const diasDiferencia = Math.floor(diferencia / (1000 * 3600 * 24));

      if (minutosDiferencia < 1) {
        return 'Ahora mismo';
      } else if (minutosDiferencia < 60) {
        return `${minutosDiferencia}m`;
      } else if (horasDiferencia < 24) {
        return `${horasDiferencia}h`;
      } else if (diasDiferencia === 1) {
        return 'Ayer';
      } else if (diasDiferencia < 7) {
        return `${diasDiferencia}d`;
      } else if (diasDiferencia < 30) {
        return `${Math.floor(diasDiferencia / 7)}sem`;
      } else {
        return fechaObj.toLocaleDateString('es-PE', {
          day: 'numeric',
          month: 'short',
          year: fechaObj.getFullYear() !== ahora.getFullYear() ? 'numeric' : undefined
        });
      }
    } catch (error) {
      return 'Fecha inválida';
    }
  }

  // Manejo de errores de imágenes
  onImageError(event: any) {
    const target = event.target as HTMLImageElement;
    target.src = 'https://via.placeholder.com/400x200/f3f4f6/9ca3af?text=Imagen+no+disponible';
  }

  onAvatarError(event: any) {
    const target = event.target as HTMLImageElement;
    const inicial = target.alt ? target.alt.charAt(0).toUpperCase() : 'U';
    target.src = `https://ui-avatars.com/api/?name=${inicial}&background=3b82f6&color=ffffff&size=128`;
  }
}