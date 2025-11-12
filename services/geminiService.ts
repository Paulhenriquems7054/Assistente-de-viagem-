

// Fix: Import `Content` type to properly handle chat history with function calls.
import { GoogleGenAI, Type, Chat, FunctionDeclaration, Content } from '@google/genai';
import type { PlannerData, ItineraryData, PackingListCategory, TravelPreference, BudgetOption, DiaryEntry, SuggestedDestination, GalleryPhoto, TravelStory, BookingInfo, LiveSuggestion, SuggestionType, ItinerarySuggestion, BookingSuggestions, FlightOption, HotelOption, MapSearchResult, TransportStatus, HiddenGem, SafetyTip, AccommodationOption, ScannedExpense, Expense, FinancialAnalysis, TravelSuggestion } from '../types';

// Initialize the Google Gemini AI client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
const model = 'gemini-2.5-flash';

// --- SCHEMAS FOR JSON RESPONSES ---

const activitySchema = {
    type: Type.OBJECT,
    properties: {
        time: { type: Type.STRING, description: "Horário da atividade (formato HH:MM)." },
        description: { type: Type.STRING, description: "Descrição concisa da atividade." },
        type: { type: Type.STRING, enum: ['Food', 'Tour', 'Culture', 'Transport', 'Lodging', 'Free Time'], description: "Tipo da atividade." },
        latitude: { type: Type.NUMBER, description: "Latitude da localização da atividade. Deve ser um número." },
        longitude: { type: Type.NUMBER, description: "Longitude da localização da atividade. Deve ser um número." },
        cost: { type: Type.NUMBER, description: "Custo estimado em moeda local (se aplicável)." },
    },
    required: ["time", "description", "type", "latitude", "longitude"]
};

const itineraryDaySchema = {
    type: Type.OBJECT,
    properties: {
        day: { type: Type.INTEGER, description: "Número do dia no roteiro (começando em 1)." },
        date: { type: Type.STRING, description: "Data do dia (formato YYYY-MM-DD)." },
        title: { type: Type.STRING, description: "Título curto e chamativo para o dia." },
        summary: { type: Type.STRING, description: "Resumo de 1-2 frases sobre o que esperar do dia." },
        activities: { type: Type.ARRAY, items: activitySchema }
    },
    required: ["day", "date", "title", "summary", "activities"]
};

const itinerarySchema = {
    type: Type.OBJECT,
    properties: {
        itinerary: { type: Type.ARRAY, items: itineraryDaySchema },
        destinationCoordinates: {
            type: Type.OBJECT,
            properties: {
                lat: { type: Type.NUMBER, description: "Latitude do centro do destino." },
                lng: { type: Type.NUMBER, description: "Longitude do centro do destino." }
            },
            required: ["lat", "lng"]
        },
        totalCost: { type: Type.NUMBER, description: "Estimativa de custo total da viagem, excluindo transporte principal (avião/carro)." }
    },
    required: ["itinerary", "destinationCoordinates", "totalCost"]
};

const packingListItemSchema = {
    type: Type.OBJECT,
    properties: {
        item: { type: Type.STRING, description: "Nome do item a ser embalado." },
        packed: { type: Type.BOOLEAN, description: "Sempre false por padrão." }
    },
    required: ["item", "packed"]
};

const packingListCategorySchema = {
    type: Type.OBJECT,
    properties: {
        // FIX: Corrected a malformed string that was breaking the TypeScript parser.
        category: { type: Type.STRING, description: "Nome da categoria (ex: Roupas, Documentos, Eletrônicos)." },
        items: { type: Type.ARRAY, items: packingListItemSchema }
    },
    required: ["category", "items"]
};

const suggestedDestinationSchema = {
    type: Type.OBJECT,
    properties: {
        destinationName: { type: Type.STRING, description: "Nome do destino (ex: 'Tóquio, Japão')." },
        description: { type: Type.STRING, description: "Breve descrição do destino com 2-3 frases." },
        reason: { type: Type.STRING, description: "Motivo pelo qual este destino corresponde às preferências do usuário." },
        estimatedCost: { type: Type.STRING, description: "Faixa de custo estimada (ex: '$$ - Moderado')." },
    },
    required: ["destinationName", "description", "reason", "estimatedCost"]
};

const storyBlockSchema = {
    type: Type.OBJECT,
    properties: {
        type: { type: Type.STRING, enum: ['text', 'image'] },
        content: { type: Type.STRING, description: "Se o tipo for 'text', este é o parágrafo. Se o tipo for 'image', este é o photoId da galeria para inserir aqui." }
    },
    required: ['type', 'content']
};

const travelStorySchema = {
    type: Type.OBJECT,
    properties: {
        suggestedTitles: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Três sugestões de títulos criativos para a história da viagem." },
        title: { type: Type.STRING, description: "O melhor título dos três sugeridos." },
        content: { type: Type.ARRAY, items: storyBlockSchema, description: "O conteúdo da história, alternando entre texto e imagens." }
    },
    required: ['suggestedTitles', 'title', 'content']
};

const mapSearchResultSchema = {
    type: Type.OBJECT,
    properties: {
        name: { type: Type.STRING, description: "Nome do local." },
        address: { type: Type.STRING, description: "Endereço completo do local." },
        description: { type: Type.STRING, description: "Breve descrição do local (1-2 frases)." },
        latitude: { type: Type.NUMBER, description: "Latitude do local." },
        longitude: { type: Type.NUMBER, description: "Longitude do local." },
    },
    required: ["name", "address", "description", "latitude", "longitude"]
};

const transportStatusSchema = {
    type: Type.OBJECT,
    properties: {
        status: { type: Type.STRING, enum: ['No Horário', 'Atrasado', 'Cancelado', 'Portão Alterado', 'Informação'], description: "O status atual do transporte." },
        details: { type: Type.STRING, description: "Uma frase explicando o status (ex: 'Atrasado em 30 minutos devido ao clima', 'Novo portão de embarque: B21')." },
    },
    required: ["status", "details"]
};

const safetyTipSchema = {
    type: Type.OBJECT,
    properties: {
        title: { type: Type.STRING, description: "Um título curto e direto para a dica de segurança (ex: 'Atenção à Noite')." },
        description: { type: Type.STRING, description: "A dica de segurança detalhada, formulada de maneira amigável e útil." }
    },
    required: ["title", "description"]
};

const liveSuggestionSchema = {
    type: Type.OBJECT,
    properties: {
        title: { type: Type.STRING, description: "Título da sugestão." },
        description: { type: Type.STRING, description: "Descrição da sugestão." },
    },
    required: ["title", "description"]
};

const hiddenGemSchema = {
    type: Type.OBJECT,
    properties: {
        name: { type: Type.STRING, description: "Nome da joia escondida." },
        description: { type: Type.STRING, description: "Descrição da joia escondida." },
        url: { type: Type.STRING, description: "URL para mais informações, se disponível." }
    },
    required: ["name", "description"]
};

const accommodationOptionSchema = {
    type: Type.OBJECT,
    properties: {
        name: { type: Type.STRING, description: "Nome do hotel, pousada ou hostel." },
        description: { type: Type.STRING, description: "Descrição curta e atrativa, destacando por que é uma boa opção econômica." },
        price: { type: Type.STRING, description: "Faixa de preço estimada por noite (ex: 'R$ 150 - R$ 250')." },
        url: { type: Type.STRING, description: "URL para mais informações ou reserva (Google Maps, Booking.com, etc.)." }
    },
    required: ["name", "description", "price", "url"]
};

const routeInfoSchema = {
    type: Type.OBJECT,
    properties: {
        distanceKm: { type: Type.NUMBER, description: "A distância total da rota de carro em quilômetros." },
    },
    required: ["distanceKm"]
};

const receiptSchema = {
    type: Type.OBJECT,
    properties: {
        totalAmount: { type: Type.NUMBER, description: "O valor total da despesa, como um número." },
        merchantName: { type: Type.STRING, description: "O nome do estabelecimento comercial." },
        transactionDate: { type: Type.STRING, description: "A data da transação no formato YYYY-MM-DD." },
        category: {
            type: Type.STRING,
            enum: ['Alimentação', 'Transporte', 'Hospedagem', 'Passeios', 'Compras', 'Outros'],
            description: "A categoria de despesa mais apropriada."
        },
    },
    required: ["totalAmount", "merchantName", "transactionDate", "category"]
};

const financialAnalysisSchema = {
    type: Type.OBJECT,
    properties: {
        budgetStatus: { 
            type: Type.STRING, 
            enum: ['Dentro do Orçamento', 'Acima do Orçamento', 'Abaixo do Orçamento'],
            description: "O status geral do orçamento com base nos gastos até agora."
        },
        summary: { 
            type: Type.STRING, 
            description: "Um resumo conciso (2-3 frases) dos padrões de gastos, destacando as principais categorias." 
        },
        recommendations: { 
            type: Type.ARRAY, 
            items: { type: Type.STRING },
            description: "Uma lista de 2 a 4 dicas acionáveis e personalizadas para o usuário com base em seus gastos."
        },
    },
    required: ["budgetStatus", "summary", "recommendations"]
};

const travelSuggestionSchema = {
    type: Type.OBJECT,
    properties: {
        name: { type: Type.STRING, description: "Nome do local." },
        address: { type: Type.STRING, description: "Endereço do local." },
        rating: { type: Type.NUMBER, description: "Avaliação do local (de 1 a 5), se disponível." },
        category: { type: Type.STRING, enum: ['Acomodação', 'Restaurante'], description: "Categoria do local." },
        url: { type: Type.STRING, description: "URL para mais informações." },
        latitude: { type: Type.NUMBER, description: "Latitude do local." },
        longitude: { type: Type.NUMBER, description: "Longitude do local." },
    },
    required: ["name", "address", "category"]
};


// --- API FUNCTIONS ---

/**
 * Generates a travel itinerary based on user's planner data.
 */
export const generateItinerary = async (data: PlannerData): Promise<ItineraryData> => {
    const prompt = `
        Crie um roteiro de viagem detalhado e textual para ${data.destination} de ${data.startDate} até ${data.endDate}.
        Orçamento: ${data.budget}.
        Preferências: ${data.preferences.join(', ')}.
        Meio de transporte no destino: ${data.transport}.
        ${data.routeDetails ? `Detalhes da rota: ${data.routeDetails}.` : ''}
        ${data.destinationDetails ? `Detalhes do destino: ${data.destinationDetails}.` : ''}
        ${data.originCity ? `A cidade de partida é ${data.originCity}.` : ''}
        ${data.userLocation ? `O usuário está partindo de coordenadas exatas lat ${data.userLocation.lat}, lng ${data.userLocation.lng}. Use essa informação para entender o ponto de partida.` : ''}

        Use a ferramenta de mapa para obter coordenadas e informações de locais REAIS e precisos para cada atividade.
        Para cada dia, forneça um título, um resumo e uma lista de atividades com horário, descrição, tipo, coordenadas (latitude/longitude) e custo estimado.
        O centro do destino principal é o que deve ser usado para 'destinationCoordinates'.
        O 'totalCost' deve ser uma estimativa total para uma pessoa, considerando as atividades, alimentação e transporte local, excluindo o custo principal de chegada (avião/carro).
        
        Retorne a resposta como um texto bem formatado. Inclua todos os detalhes pedidos de forma clara.
    `;

    const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
            tools: [{ googleMaps: {} }],
            toolConfig: data.userLocation ? {
                retrievalConfig: {
                    latLng: {
                        latitude: data.userLocation.lat,
                        longitude: data.userLocation.lng,
                    }
                }
            } : undefined,
        },
    });
    
    const followUpPrompt = `
        Com base no texto do roteiro de viagem a seguir, extraia as informações em um formato JSON.
        O JSON deve seguir a estrutura do schema 'itinerarySchema' fornecido.
        Texto do roteiro:
        ${response.text}
    `;

    const jsonResponse = await ai.models.generateContent({
        model,
        contents: followUpPrompt,
        config: {
            responseMimeType: 'application/json',
            responseSchema: itinerarySchema,
        }
    });

    const jsonText = jsonResponse.text.trim();
    try {
        return JSON.parse(jsonText) as ItineraryData;
    } catch (e) {
        console.error("Failed to parse itinerary JSON:", jsonText);
        throw new Error("A resposta da IA não estava em um formato JSON válido.");
    }
};

/**
 * Finds travel suggestions like hotels and restaurants.
 */
export const findTravelSuggestions = async (data: PlannerData): Promise<TravelSuggestion[]> => {
    const prompt = `
        Usando a busca do Google, encontre sugestões de viagem para ${data.destination} durante o período de ${data.startDate} a ${data.endDate}.
        A viagem é para ${data.numberOfPeople} pessoa(s) e é do tipo '${data.tripType}', com um orçamento '${data.budget}'.
        Sugira 3 hotéis ou pousadas (categoria 'Acomodação') e 5 restaurantes ou lanchonetes (categoria 'Restaurante') que correspondam a estas preferências.
        Para cada sugestão, forneça nome, endereço, avaliação (um número de 1 a 5, se disponível), categoria ('Acomodação' ou 'Restaurante'), um link para mais informações, e as coordenadas geográficas (latitude e longitude).
        Seja conciso. Organize a resposta em texto. Se não encontrar nada, retorne um texto informando.
    `;

    const groundedResponse = await ai.models.generateContent({
        model,
        contents: prompt,
        config: { tools: [{ googleSearch: {} }, { googleMaps: {} }] },
    });

    const followUpPrompt = `
        Com base no texto a seguir, extraia as sugestões em um formato JSON.
        O JSON deve ser um array de objetos, onde cada objeto segue o schema 'travelSuggestionSchema' fornecido.
        Se nenhuma sugestão for encontrada, retorne um array vazio [].
        Texto:
        ${groundedResponse.text}
    `;
    
    const jsonResponse = await ai.models.generateContent({
        model,
        contents: followUpPrompt,
        config: {
            responseMimeType: 'application/json',
            responseSchema: {
                type: Type.ARRAY,
                items: travelSuggestionSchema,
            },
        },
    });

    const jsonText = jsonResponse.text.trim();
    try {
        return JSON.parse(jsonText) as TravelSuggestion[];
    } catch (e) {
        console.error("Failed to parse travel suggestions JSON:", jsonText, e);
        return []; // Return empty array on failure
    }
};

/**
 * Starts a new chat session with context about the itinerary.
 */
export const startChat = (itinerary: ItineraryData['itinerary']): Chat => {
    const systemInstruction = `
        Você é um assistente de viagens amigável e prestativo. O usuário já tem um roteiro planejado.
        Seu conhecimento principal deve se basear neste roteiro. Evite sugerir mudanças drásticas a menos que solicitado.
        Responda às perguntas do usuário sobre o roteiro, como "O que vamos fazer à tarde no dia 3?" ou "Qual o restaurante do primeiro dia?".
        Seja conciso e direto.

        Roteiro do usuário:
        ${JSON.stringify(itinerary, null, 2)}
    `;

    const chat = ai.chats.create({
        model,
        config: {
            systemInstruction,
        }
    });
    return chat;
};

/**
 * Generates a packing list based on the trip details.
 */
export const generatePackingList = async (data: PlannerData): Promise<PackingListCategory[]> => {
    const prompt = `
        Crie uma lista de bagagem sugerida para uma viagem para ${data.destination} de ${data.startDate} até ${data.endDate}.
        As preferências de viagem são: ${data.preferences.join(', ')}.
        Detalhes adicionais: ${data.destinationDetails}.
        Organize os itens em categorias como 'Roupas', 'Documentos', 'Eletrônicos', 'Higiene', 'Farmácia', etc.
        Para cada item, o valor de 'packed' deve ser 'false'.
        Retorne a resposta EXCLUSIVAMENTE como um array de objetos JSON.
    `;

    const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
            responseMimeType: 'application/json',
            responseSchema: {
                type: Type.ARRAY,
                items: packingListCategorySchema,
            },
        },
    });

    const jsonText = response.text.trim();
    try {
        return JSON.parse(jsonText) as PackingListCategory[];
    } catch (e) {
        console.error("Failed to parse packing list JSON:", jsonText);
        throw new Error("A resposta da IA não estava em um formato JSON válido.");
    }
};

/**
 * Generates a creative summary of the trip based on diary entries.
 */
export const generateDiarySummary = async (entries: DiaryEntry[]): Promise<string> => {
    const prompt = `
        Com base nas seguintes anotações e descrições de fotos de um diário de viagem, crie um resumo narrativo e criativo da viagem em 2-3 parágrafos.
        Capture o sentimento e os destaques da viagem.

        Diário:
        ${JSON.stringify(entries, null, 2)}
    `;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro', // Using a more creative model for this task
        contents: prompt,
    });

    return response.text;
};


/**
 * Finds destination suggestions based on user preferences.
 */
export const findDestinations = async (
    { experience, budget, month }: { experience: TravelPreference, budget: BudgetOption, month: string }
): Promise<Omit<SuggestedDestination, 'imageUrl'>[]> => {
    const prompt = `
        Aja como um especialista em viagens. Usando a ferramenta de mapa para garantir que os locais sejam reais, sugira 3 destinos de viagem para um usuário com as seguintes preferências:
        - Tipo de experiência: ${experience}
        - Orçamento: ${budget}
        - Mês da viagem: ${month}

        Considere destinos em todo o mundo, mas inclua também opções na América do Sul, especialmente se o orçamento for 'Econômico' ou 'Moderado', pois são ótimas opções de custo-benefício.

        Para cada sugestão, forneça o nome do destino, uma breve descrição (2-3 frases), um motivo pelo qual é uma boa escolha e uma estimativa de custo.
        Não inclua uma URL de imagem.
        Retorne a resposta em texto.
    `;
    
    const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
            tools: [{ googleMaps: {} }],
        },
    });
    
    const followUpPrompt = `
        Com base no texto a seguir, extraia as sugestões em um formato JSON.
        O JSON deve ser um array de 3 objetos, onde cada objeto segue o schema definido.
        Se nenhuma sugestão for encontrada no texto, retorne um array vazio [].
        Texto:
        ${response.text}
    `;

    const jsonResponse = await ai.models.generateContent({
        model,
        contents: followUpPrompt,
        config: {
            responseMimeType: 'application/json',
            responseSchema: {
                type: Type.ARRAY,
                items: suggestedDestinationSchema
            },
        },
    });

    const jsonText = jsonResponse.text.trim();
    try {
        return JSON.parse(jsonText) as Omit<SuggestedDestination, 'imageUrl'>[];
    } catch (e) {
        console.error("Failed to parse destinations JSON:", jsonText);
        throw new Error("A resposta da IA não estava em um formato JSON válido.");
    }
};

/**
 * Generates an inspirational image for a destination.
 */
export const generateDestinationImage = async (destinationName: string, preference: TravelPreference, budget: BudgetOption): Promise<string> => {
    const prompt = `Uma foto cinematográfica e inspiradora de ${destinationName}, com foco em ${preference}, com uma atmosfera de ${budget}. A imagem deve ser de alta qualidade, vibrante e sem texto.`;

    try {
        const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt: prompt,
            config: {
                numberOfImages: 1,
                outputMimeType: 'image/jpeg',
                aspectRatio: '16:9'
            },
        });

        if (response.generatedImages && response.generatedImages.length > 0) {
            const base64ImageBytes: string = response.generatedImages[0].image.imageBytes;
            return `data:image/jpeg;base64,${base64ImageBytes}`;
        } else {
            throw new Error("A API não retornou imagens.");
        }
    } catch (error) {
        console.error(`Failed to generate destination image for ${destinationName}:`, error);
        throw new Error(`Não foi possível gerar a imagem para ${destinationName}.`);
    }
};


/**
 * Generates a travel story from diary entries and photos.
 */
export const generateTravelStory = async (diaryEntries: DiaryEntry[], galleryPhotos: GalleryPhoto[]): Promise<TravelStory> => {
    const photoList = galleryPhotos.map(p => ` - photoId: ${p.id}`).join('\n');
    const prompt = `
        Aja como um escritor de viagens profissional e crie uma narrativa de viagem envolvente em primeira pessoa.
        
        INPUTS:
        1. Diário de Viagem (anotações do usuário):
        ${JSON.stringify(diaryEntries, null, 2)}

        2. Galeria de Fotos Disponíveis (use os photoIds para referência):
        ${photoList}

        TAREFA:
        - Crie uma história cronológica e emocional da viagem. Use as anotações do diário como base para os eventos e sentimentos.
        - Intercale a narrativa com placeholders de imagem nos momentos mais apropriados. Para cada imagem, use o 'photoId' mais relevante da galeria.
        - Crie 3 sugestões de títulos criativos para a história.
        - Selecione o melhor título dos 3.
        - Estruture a resposta EXCLUSIVAMENTE como um objeto JSON.
    `;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: prompt,
        config: {
            responseMimeType: 'application/json',
            responseSchema: travelStorySchema,
            thinkingConfig: { thinkingBudget: 32768 }
        },
    });

    const jsonText = response.text.trim();
    try {
        return JSON.parse(jsonText) as TravelStory;
    } catch (e) {
        console.error("Failed to parse travel story JSON:", jsonText);
        throw new Error("A resposta da IA não estava em um formato JSON válido.");
    }
};

/**
 * Finds booking information for a travel activity using Google Search.
 */
export const findBookingInfo = async (activityDescription: string): Promise<BookingInfo[]> => {
    const prompt = `
        Usando a busca do Google, encontre informações de reserva de ingressos para a atividade: "${activityDescription}".
        Priorize o site oficial e, em seguida, 1 ou 2 parceiros de venda de ingressos confiáveis e bem conhecidos (como GetYourGuide, Tiqets, Viator).
        Para cada opção encontrada, forneça o nome do provedor, a URL direta para a página de compra e uma breve descrição do que o ingresso inclui.
        Se nada for encontrado, retorne uma resposta em texto dizendo que não encontrou.
    `;

    const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
            tools: [{ googleSearch: {} }],
        },
    });
    
    // Since we are not enforcing a JSON schema, we need to instruct the model to create one and parse it
    const followUpPrompt = `
        Com base no texto a seguir, extraia as informações de reserva em um formato JSON.
        O JSON deve ser um array de objetos, onde cada objeto tem 'provider', 'url', e 'description'.
        Se nenhuma informação de reserva for encontrada no texto, retorne um array vazio [].
        Texto:
        ${response.text}
    `;

    const jsonResponse = await ai.models.generateContent({
        model,
        contents: followUpPrompt
    });

    const jsonText = jsonResponse.text.trim().replace(/```json|```/g, '');
    try {
        return JSON.parse(jsonText) as BookingInfo[];
    } catch (e) {
        console.error("Failed to parse booking info JSON:", jsonText, e);
        return [];
    }
};

/**
 * Gets live, location-based suggestions for a traveler.
 */
export const getLiveSuggestions = async (
    location: { lat: number; lng: number },
    preferences: TravelPreference[],
    suggestionType: SuggestionType
): Promise<LiveSuggestion[]> => {
    let promptAction = '';
    switch(suggestionType) {
        case 'lunch':
            promptAction = 'sugira 3 excelentes opções de almoço nas proximidades com boas avaliações, variando em preço.';
            break;
        case 'culture':
            promptAction = 'sugira 2 atividades culturais ou pontos de interesse nas proximidades que o usuário pode visitar agora.';
            break;
        case 'tip':
            promptAction = 'forneça uma dica rápida, fato interessante ou segredo local sobre a área imediata onde o usuário está.';
            break;
    }

    const prompt = `
        Aja como um guia turístico local experiente. O usuário está em uma localização específica fornecida ao sistema.
        As preferências de viagem do usuário são: ${preferences.join(', ')}.
        Com base na localização atual do usuário, ${promptAction}
        Para cada sugestão, forneça um título e uma breve descrição.
        Se nada for encontrado, retorne uma resposta em texto dizendo que não encontrou.
    `;

    const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
            tools: [{ googleMaps: {} }],
            toolConfig: {
              retrievalConfig: {
                latLng: {
                  latitude: location.lat,
                  longitude: location.lng
                }
              }
            },
        },
    });

    const followUpPrompt = `
        Com base no texto a seguir, extraia as sugestões em um formato JSON.
        O JSON deve ser um array de objetos, onde cada objeto tem 'title' e 'description'.
        Se nenhuma sugestão for encontrada no texto, retorne um array vazio [].
        Texto:
        ${response.text}
    `;
    const jsonResponse = await ai.models.generateContent({
        model,
        contents: followUpPrompt,
        config: {
            responseMimeType: 'application/json',
            responseSchema: {
                type: Type.ARRAY,
                items: liveSuggestionSchema,
            }
        }
    });
    
    const jsonText = jsonResponse.text.trim();
    try {
        return JSON.parse(jsonText) as LiveSuggestion[];
    } catch (e) {
        console.error("Failed to parse live suggestions JSON:", jsonText, e);
        return [];
    }
};

/**
 * Analyzes an itinerary and suggests optimizations.
 */
export const optimizeItinerary = async (itineraryData: ItineraryData): Promise<ItinerarySuggestion[]> => {
    const prompt = `
        Aja como um guia turístico local especialista para ${itineraryData.itinerary[0]?.title.split('em ')[1] || 'o destino'}.
        Analise o seguinte roteiro de viagem e forneça sugestões para otimizá-lo.
        
        Seu objetivo é tornar o roteiro mais realista e agradável, considerando:
        1.  **Tempo de deslocamento:** Use as informações do mapa para estimar o tempo de viagem entre as atividades. Se duas atividades estiverem muito distantes para o tempo alocado, sugira uma reordenação.
        2.  **Horários de funcionamento:** Considere horários de funcionamento reais para os tipos de atividades (ex: museus fecham à noite, restaurantes para almoço/jantar).
        3.  **Ritmo:** Evite dias excessivamente corridos ou com muito tempo ocioso. Sugira agrupar atividades geograficamente próximas.

        Roteiro para análise:
        ${JSON.stringify(itineraryData.itinerary, null, 2)}

        Forneça uma lista de sugestões de otimização em texto. Para cada sugestão, indique o dia, a sugestão específica e o motivo.
        Se o roteiro já parecer bem otimizado, retorne um texto parabenizando e afirmando que o plano é sólido.
    `;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: prompt,
        config: {
            tools: [{ googleMaps: {} }],
            thinkingConfig: { thinkingBudget: 32768 }
        },
    });

    const followUpPrompt = `
        Com base no texto a seguir, extraia as sugestões de otimização em um formato JSON.
        O JSON deve ser um array de objetos, onde cada objeto tem 'day' (number), 'suggestion' (string), e 'reason' (string).
        Se nenhuma sugestão for encontrada ou se o texto indicar que o plano é sólido, retorne um array com um único objeto parabenizando o usuário.
        Texto:
        ${response.text}
    `;

    const jsonResponse = await ai.models.generateContent({
        model,
        contents: followUpPrompt,
        config: {
            responseMimeType: 'application/json',
            responseSchema: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        day: { type: Type.INTEGER },
                        suggestion: { type: Type.STRING },
                        reason: { type: Type.STRING },
                    },
                    required: ["day", "suggestion", "reason"]
                }
            },
        },
    });


    const jsonText = jsonResponse.text.trim();
    try {
        return JSON.parse(jsonText) as ItinerarySuggestion[];
    } catch (e) {
        console.error("Failed to parse itinerary suggestions JSON:", jsonText);
        throw new Error("A resposta da IA não estava em um formato JSON válido.");
    }
};

/**
 * Analyzes an image with a text prompt.
 */
export const analyzeImage = async (imageDataBase64: string, prompt: string): Promise<string> => {
    const imagePart = {
        inlineData: {
            mimeType: 'image/jpeg',
            data: imageDataBase64.split(',')[1], // Remove the "data:image/jpeg;base64," part
        },
    };
    const textPart = {
        text: prompt,
    };

    const response = await ai.models.generateContent({
        model,
        contents: { parts: [imagePart, textPart] },
    });

    return response.text;
};

/**
 * Analyzes a receipt image and extracts expense details.
 */
export const analyzeReceipt = async (imageDataBase64: string): Promise<ScannedExpense> => {
    const imagePart = {
        inlineData: {
            mimeType: 'image/jpeg',
            data: imageDataBase64.split(',')[1],
        },
    };
    const textPart = {
        text: `Analise este recibo. Extraia o valor total (totalAmount), o nome do estabelecimento (merchantName), a data da transação (transactionDate no formato YYYY-MM-DD) e sugira a categoria de despesa mais apropriada (category) entre as opções: 'Alimentação', 'Transporte', 'Hospedagem', 'Passeios', 'Compras', 'Outros'. Retorne EXCLUSIVAMENTE como um objeto JSON.`,
    };

    const response = await ai.models.generateContent({
        model,
        contents: { parts: [imagePart, textPart] },
        config: {
            responseMimeType: 'application/json',
            responseSchema: receiptSchema,
        },
    });

    const jsonText = response.text.trim();
    try {
        return JSON.parse(jsonText) as ScannedExpense;
    } catch (e) {
        console.error("Failed to parse receipt JSON:", jsonText);
        throw new Error("A IA não conseguiu extrair as informações do recibo em um formato válido.");
    }
};

/**
 * Analyzes trip expenses and provides financial advice.
 */
export const analyzeExpenses = async (expenses: Expense[], totalBudget: number, startDate: string, endDate: string): Promise<FinancialAnalysis> => {
    // calculate trip duration
    const start = new Date(startDate);
    const end = new Date(endDate);
    const durationDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    const daysSoFar = Math.ceil((new Date().getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    
    const prompt = `
        Aja como um consultor financeiro de viagens. Analise os seguintes dados de despesa de uma viagem e forneça conselhos.

        Dados da Viagem:
        - Orçamento Total: R$ ${totalBudget.toFixed(2)}
        - Duração Total da Viagem: ${durationDays} dias
        - Dias de viagem até agora: ${daysSoFar > 0 ? daysSoFar : 1} dias
        - Despesas Registradas até agora: ${JSON.stringify(expenses, null, 2)}

        Sua Tarefa:
        1. Calcule o gasto médio diário e compare-o com o orçamento diário médio (Orçamento Total / Duração Total).
        2. Analise em quais categorias (Alimentação, Transporte, etc.) o usuário está gastando mais.
        3. Determine se o usuário está dentro, acima ou abaixo do orçamento projetado para o momento atual da viagem.
        4. Forneça um resumo conciso (2-3 frases) da situação financeira da viagem.
        5. Ofereça de 2 a 4 recomendações práticas e personalizadas. Se o usuário estiver acima do orçamento em alimentação, sugira opções mais baratas. Se estiver economizando, elogie e sugira uma pequena extravagância que se encaixe no orçamento. Seja específico e útil.

        Retorne a resposta EXCLUSIVAMENTE como um objeto JSON.
    `;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro', // Using a more powerful model for analysis
        contents: prompt,
        config: {
            responseMimeType: 'application/json',
            responseSchema: financialAnalysisSchema,
        },
    });

    const jsonText = response.text.trim();
    try {
        return JSON.parse(jsonText) as FinancialAnalysis;
    } catch (e) {
        console.error("Failed to parse financial analysis JSON:", jsonText);
        throw new Error("A IA não conseguiu analisar as despesas em um formato válido.");
    }
};



// --- BOOKING SUGGESTIONS ---

const flightOptionSchema = {
    type: Type.OBJECT,
    properties: {
        airline: { type: Type.STRING, description: "Nome fictício de uma companhia aérea." },
        departureTime: { type: Type.STRING, description: "Horário de partida no formato HH:MM." },
        arrivalTime: { type: Type.STRING, description: "Horário de chegada no formato HH:MM." },
        duration: { type: Type.STRING, description: "Duração total do voo, ex: '3h 15m'." },
        price: { type: Type.NUMBER, description: "Preço da passagem em BRL." },
        stops: { type: Type.INTEGER, description: "Número de paradas." },
        bookingUrl: { type: Type.STRING, description: "Use um placeholder URL como '#'." },
    },
    required: ["airline", "departureTime", "arrivalTime", "duration", "price", "stops", "bookingUrl"]
};

const hotelOptionSchema = {
    type: Type.OBJECT,
    properties: {
        hotelName: { type: Type.STRING, description: "Nome fictício de um hotel." },
        rating: { type: Type.NUMBER, description: "Avaliação do hotel de 1 a 5, ex: 4.5." },
        pricePerNight: { type: Type.NUMBER, description: "Preço por noite em BRL." },
        amenities: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Lista de 3 a 5 comodidades principais." },
        bookingUrl: { type: Type.STRING, description: "Use um placeholder URL como '#'." },
    },
    required: ["hotelName", "rating", "pricePerNight", "amenities", "bookingUrl"]
};

const bookingSuggestionsSchema = {
    type: Type.OBJECT,
    properties: {
        flights: { type: Type.ARRAY, items: flightOptionSchema, description: "Uma lista de 3 sugestões de voos." },
        hotels: { type: Type.ARRAY, items: hotelOptionSchema, description: "Uma lista de 3 sugestões de hotéis." },
    },
    required: ["flights", "hotels"]
};

export const findBookingSuggestions = async (plannerData: PlannerData): Promise<BookingSuggestions> => {
    const prompt = `
        Aja como um agente de viagens. Usando a busca do Google, encontre 3 opções de voos e 3 opções de hotéis para uma viagem com os seguintes detalhes:
        - Origem: ${plannerData.originCity || 'São Paulo, Brasil'}
        - Destino: ${plannerData.destination}
        - Data de Partida: ${plannerData.startDate}
        - Data de Retorno: ${plannerData.endDate}
        - Orçamento: ${plannerData.budget}
        - Hóspedes: 2 (para hotéis)

        Para os voos, encontre informações realistas incluindo companhia aérea, horários de partida e chegada, duração total, preço aproximado em BRL, número de paradas, e um link de reserva (pode ser para Google Flights, Decolar, etc.).
        Para os hotéis, encontre opções que se alinhem com o orçamento ('${plannerData.budget}'). Forneça o nome do hotel, avaliação (1-5 estrelas), preço aproximado por noite em BRL, 3-5 comodidades principais, e um link de reserva (pode ser para Booking.com, Hoteis.com, etc.).
        
        Se não encontrar informações, informe no texto. Organize a resposta de forma clara, separando voos e hotéis.
    `;

    const groundedResponse = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
            tools: [{ googleSearch: {} }],
        },
    });

    const followUpPrompt = `
        Com base no texto a seguir que contém sugestões de voos e hotéis, extraia as informações em um formato JSON.
        O JSON deve ser um objeto único que corresponda exatamente ao schema 'bookingSuggestionsSchema' fornecido.
        Para a propriedade 'flights', crie um array com até 3 objetos de voo.
        Para a propriedade 'hotels', crie um array com até 3 objetos de hotel.
        Se alguma informação específica (como 'bookingUrl') não estiver no texto, use '#' como placeholder. Os preços devem ser números. Se não houver sugestões para voos ou hotéis, retorne um array vazio para a respectiva chave.

        Texto para extração:
        ${groundedResponse.text}
    `;

    const jsonResponse = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: followUpPrompt,
        config: {
            responseMimeType: 'application/json',
            responseSchema: bookingSuggestionsSchema,
        },
    });

    const jsonText = jsonResponse.text.trim();
    try {
        const result = JSON.parse(jsonText) as BookingSuggestions;
        return {
            flights: result.flights || [],
            hotels: result.hotels || [],
        };
    } catch (e) {
        console.error("Failed to parse booking suggestions JSON:", jsonText, e);
        throw new Error("A IA não conseguiu gerar sugestões de reserva em um formato válido.");
    }
};

/**
 * Searches for places on a map using a text query.
 */
export const searchPlacesOnMap = async (query: string, center: { lat: number, lng: number }): Promise<MapSearchResult[]> => {
    const prompt = `
        Aja como um assistente de busca de locais. Usando a ferramenta de mapa, encontre até 10 locais relevantes para a busca por "${query}" perto das coordenadas lat=${center.lat}, lng=${center.lng}.
        Para cada local, forneça o nome, endereço, uma breve descrição, latitude e longitude.
        Retorne os resultados como texto. Se nada for encontrado, retorne um texto simples informando.
    `;

    const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
            tools: [{ googleMaps: {} }],
            toolConfig: {
              retrievalConfig: {
                latLng: {
                  latitude: center.lat,
                  longitude: center.lng
                }
              }
            },
        },
    });

    const followUpPrompt = `
        Com base no texto a seguir, extraia as informações dos locais em um formato JSON.
        O JSON deve ser um array de objetos, onde cada objeto segue o schema definido.
        Se nenhuma informação for encontrada no texto, retorne um array vazio [].
        Texto:
        ${response.text}
    `;

    const jsonResponse = await ai.models.generateContent({
        model,
        contents: followUpPrompt,
        config: {
            responseMimeType: 'application/json',
            responseSchema: {
                type: Type.ARRAY,
                items: mapSearchResultSchema,
            },
        },
    });

    const jsonText = jsonResponse.text.trim();
    try {
        return JSON.parse(jsonText) as MapSearchResult[];
    } catch (e) {
        console.error("Failed to parse map search results JSON:", jsonText, e);
        return [];
    }
};

// --- REAL-TIME ASSISTANT FUNCTIONS ---

// Simulates checking flight status
const checkFlightStatus = (args: { flightNumber: string, date: string }): { status: string, gate: string, delay: string } => {
    console.log("Simulating flight status check for:", args);
    const statuses = [
        { status: 'No Horário', gate: `A${Math.floor(Math.random() * 20)}`, delay: '0 min' },
        { status: 'Atrasado', gate: `B${Math.floor(Math.random() * 20)}`, delay: '30 min' },
        { status: 'Portão Alterado', gate: `C${Math.floor(Math.random() * 20)}`, delay: '0 min' }
    ];
    return statuses[Math.floor(Math.random() * statuses.length)];
}

const transportStatusDeclaration: FunctionDeclaration = {
    name: 'verificarStatusDoTransporte',
    description: "Verifica o status em tempo real de um voo ou outro meio de transporte.",
    parameters: {
        type: Type.OBJECT,
        properties: {
            descricaoTransporte: { type: Type.STRING, description: "A descrição completa da atividade de transporte, ex: 'Voo LATAM JJ3456 para Paris (CDG)'." },
        },
        required: ["descricaoTransporte"]
    }
};

export const getTransportStatus = async (activity: { description: string }): Promise<TransportStatus> => {
    const prompt = `
      Aja como um assistente de logística. O usuário quer saber o status de sua próxima viagem: "${activity.description}".
      Use a ferramenta 'verificarStatusDoTransporte' para obter as informações.
      Depois, interprete a resposta da ferramenta e formule o status final.
    `;
    
    // Fix: Explicitly type `history` as `Content[]` to allow for function call and response parts.
    const history: Content[] = [{ role: 'user', parts: [{ text: prompt }] }];

    // 1. First API call to get the function call
    const response1 = await ai.models.generateContent({
        model,
        contents: history,
        config: {
            tools: [{ functionDeclarations: [transportStatusDeclaration] }],
        },
    });

    if (response1.functionCalls && response1.functionCalls[0]?.name === 'verificarStatusDoTransporte') {
        const fc = response1.functionCalls[0];
        // 2. Simulate calling the tool and getting a result
        const toolResult = checkFlightStatus(fc.args as any);
        
        history.push({ role: 'model', parts: [{ functionCall: fc }] });
        history.push({ role: 'user', parts: [{ functionResponse: { name: fc.name, response: toolResult } }] });

        // 3. Second API call to let the model interpret the tool's result
        const response2 = await ai.models.generateContent({
            model,
            contents: history,
            config: {
                responseMimeType: 'application/json',
                responseSchema: transportStatusSchema,
            }
        });

        const jsonText = response2.text.trim();
        try {
            return JSON.parse(jsonText) as TransportStatus;
        } catch (e) {
            console.error("Failed to parse transport status JSON:", jsonText, e);
            throw new Error("A IA não conseguiu interpretar o status do transporte.");
        }
    }

    throw new Error("Não foi possível verificar o status do transporte.");
};

export const getHiddenGems = async (location: { lat: number, lng: number }, preferences: TravelPreference[]): Promise<HiddenGem[]> => {
    const prompt = `
        Aja como um guia local super antenado. O usuário está em uma localização específica e tem as preferências: ${preferences.join(', ')}.
        Usando a busca do Google, encontre até 3 "joias escondidas" ou experiências locais autênticas nas proximidades (até 1-2 km).
        Evite pontos turísticos óbvios. Procure por mercados de rua, pequenos cafés, galerias de arte independentes, eventos locais ou parques que os turistas não costumam visitar.
        Para cada sugestão, forneça o nome, uma descrição convincente e, se encontrar, a URL para mais informações.
        Se nada for encontrado, retorne um texto simples informando que nada foi encontrado.
    `;
    
    const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
            tools: [{ googleSearch: {} }, { googleMaps: {} }],
             toolConfig: {
              retrievalConfig: {
                latLng: {
                  latitude: location.lat,
                  longitude: location.lng
                }
              }
            },
        },
    });

    const followUpPrompt = `
        Com base no texto a seguir, extraia as sugestões em um formato JSON.
        O JSON deve ser um array de objetos, onde cada objeto tem 'name', 'description', e opcionalmente 'url'.
        Se nenhuma sugestão for encontrada no texto, retorne um array vazio [].
        Texto:
        ${response.text}
    `;
    const jsonResponse = await ai.models.generateContent({
        model,
        contents: followUpPrompt,
        config: {
            responseMimeType: 'application/json',
            responseSchema: {
                type: Type.ARRAY,
                items: hiddenGemSchema,
            }
        }
    });
    
    const jsonText = jsonResponse.text.trim();
    try {
        return JSON.parse(jsonText) as HiddenGem[];
    } catch (e) {
        console.error("Failed to parse hidden gems JSON:", jsonText, e);
        return [];
    }
};

const getSafetyInfo = (args: { lat: number, lng: number }): { lighting: 'boa' | 'razoável' | 'baixa', publicTransport: 'disponível' | 'limitado' | 'indisponível' } => {
    console.log("Simulating safety info check for:", args);
    const hour = new Date().getHours();
    if (hour >= 22 || hour < 5) { // Late night
        return { lighting: 'baixa', publicTransport: 'limitado' };
    }
    if (hour >= 19) { // Evening
        return { lighting: 'razoável', publicTransport: 'disponível' };
    }
    return { lighting: 'boa', publicTransport: 'disponível' }; // Daytime
};

const safetyInfoDeclaration: FunctionDeclaration = {
    name: 'obterInformacoesDeSeguranca',
    description: "Obtém informações contextuais de segurança para uma localização.",
    parameters: {
        type: Type.OBJECT,
        properties: {
            lat: { type: Type.NUMBER },
            lng: { type: Type.NUMBER },
        },
        required: ["lat", "lng"]
    }
};

export const getSafetyTips = async (location: { lat: number, lng: number }): Promise<SafetyTip> => {
    const prompt = `
        Aja como um companheiro de viagem cuidadoso e especialista em segurança. O usuário está em uma localização específica.
        Use a ferramenta 'obterInformacoesDeSeguranca' para obter o contexto atual.
        Com base na resposta da ferramenta, formule uma dica de segurança útil e amigável. Não soe alarmista, apenas cauteloso.
        Retorne a resposta EXCLUSIVAMENTE como um objeto JSON.
    `;

    // Fix: Explicitly type `history` as `Content[]` to allow for function call and response parts.
    const history: Content[] = [{ role: 'user', parts: [{ text: prompt }] }];

    const response1 = await ai.models.generateContent({
        model,
        contents: history,
        config: { tools: [{ functionDeclarations: [safetyInfoDeclaration] }] }
    });

    if (response1.functionCalls && response1.functionCalls[0]?.name === 'obterInformacoesDeSeguranca') {
        const fc = response1.functionCalls[0];
        const toolResult = getSafetyInfo(fc.args as any);

        history.push({ role: 'model', parts: [{ functionCall: fc }] });
        history.push({ role: 'user', parts: [{ functionResponse: { name: fc.name, response: toolResult } }] });

        const response2 = await ai.models.generateContent({
            model,
            contents: history,
            config: {
                responseMimeType: 'application/json',
                responseSchema: safetyTipSchema,
            }
        });
        
        const jsonText = response2.text.trim();
        try {
            return JSON.parse(jsonText) as SafetyTip;
        } catch (e) {
            console.error("Failed to parse safety tip JSON:", jsonText, e);
            throw new Error("A IA não conseguiu gerar uma dica de segurança.");
        }
    }

    throw new Error("Não foi possível obter informações de segurança.");
};

export const findBudgetAccommodations = async (destination: string, budget: BudgetOption): Promise<AccommodationOption[]> => {
    const prompt = `
        Aja como um especialista em viagens econômicas. Usando a busca do Google, encontre 3 opções de hospedagem de bom custo-benefício (hotéis, pousadas, hostels) em ${destination}.
        As sugestões devem ser adequadas para um orçamento '${budget}'.
        Priorize locais com boas avaliações e que ofereçam uma experiência local autêntica, se possível.
        Para cada sugestão, forneça o nome, uma breve descrição, uma faixa de preço por noite e um link para mais detalhes.
        Se nada for encontrado, retorne um texto simples informando.
    `;

    const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
            tools: [{ googleSearch: {} }],
        },
    });

    const followUpPrompt = `
        Com base no texto a seguir, extraia as informações de hospedagem em um formato JSON.
        O JSON deve ser um array de objetos, onde cada objeto segue o schema de Acomodação.
        Se nenhuma informação for encontrada, retorne um array vazio [].
        Texto:
        ${response.text}
    `;

    const jsonResponse = await ai.models.generateContent({
        model,
        contents: followUpPrompt,
        config: {
            responseMimeType: 'application/json',
            responseSchema: {
                type: Type.ARRAY,
                items: accommodationOptionSchema
            },
        }
    });
    
    const jsonText = jsonResponse.text.trim();
    try {
        return JSON.parse(jsonText) as AccommodationOption[];
    } catch (e) {
        console.error("Failed to parse accommodation JSON:", jsonText, e);
        return [];
    }
};

export const getRouteInfo = async (origin: string, destination: string): Promise<{ distanceKm: number }> => {
    const prompt = `
        Usando a ferramenta de mapa, calcule a distância de carro em quilômetros entre "${origin}" e "${destination}".
        Responda com o valor em um texto simples, por exemplo: "A distância é 123 km."
    `;
    
    const textResponse = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
            tools: [{ googleMaps: {} }],
        },
    });

    const followUpPrompt = `
        Com base no texto a seguir, extraia a distância em quilômetros e retorne em formato JSON.
        O JSON deve seguir o schema 'routeInfoSchema' fornecido.
        Texto:
        ${textResponse.text}
    `;

    const jsonResponse = await ai.models.generateContent({
        model,
        contents: followUpPrompt,
        config: {
            responseMimeType: 'application/json',
            responseSchema: routeInfoSchema
        },
    });
    
    const jsonText = jsonResponse.text.trim();
    try {
        return JSON.parse(jsonText) as { distanceKm: number };
    } catch (e) {
        console.error("Failed to parse route info JSON:", jsonText, e);
        throw new Error("Não foi possível determinar a distância da rota.");
    }
};