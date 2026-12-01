const apiUrl = 'https://web-basics-api-gagashaggy.msk1.amvera.tech/labs/api/';
const apiKey = '7e0a066e-cd86-3979-b893-f178f1b08c04';
let dishes = [];

async function loadDishes() {
    const response = await fetch(`${apiUrl}dishes/default?api_key=${apiKey}`);
    if (!response.ok) {
        throw new Error('Не удалось загрузить блюда');
    }

    dishes = (await response.json()).map(dish => ({
        ...dish,
        category: dish.category === 'main-course' ? 'main' : dish.category,
        image: `${apiUrl}${dish.image}?api_key=${apiKey}`
    }));
}
