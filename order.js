// По одному выбранному блюду для каждой категории.
const selectedDishes = {
    soup: null,
    main: null,
    salad: null,
    drink: null,
    dessert: null
};

const orderKey = 'lab8-order';
const checkoutList = document.getElementById('checkout-list');
const orderForm = document.querySelector('.order-form');

function saveOrder() {
    const ids = Object.values(selectedDishes).filter(Boolean).map(dish => dish.id);
    localStorage.setItem(orderKey, JSON.stringify(ids));
}

// Создание абзаца с нужным классом и текстом.
function createParagraph(className, text) {
    const paragraph = document.createElement('p');

    paragraph.className = className;
    paragraph.textContent = text;

    return paragraph;
}

// Создание карточек блюд.
function renderDishes() {
    const displayedDishes = checkoutList
        ? Object.values(selectedDishes).filter(Boolean)
        : [...dishes].sort((a, b) => a.name.localeCompare(b.name, 'ru'));

    for (const dish of displayedDishes) {
        const card = document.createElement('div');
        card.className = 'dish-block';
        card.dataset.dish = dish.keyword;

        const image = document.createElement('img');
        image.src = dish.image;
        image.alt = dish.name;
        image.className = 'dish-image';

        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'dish-button';
        button.textContent = checkoutList ? 'Удалить' : 'Добавить';

        button.setAttribute('aria-label', `${button.textContent}: ${dish.name}`);

        card.append(
            image,
            createParagraph('dish-price', `${dish.price}₽`),
            createParagraph('dish-name', dish.name),
            createParagraph('dish-weight', dish.count),
            button
        );

        if (checkoutList) {
            button.addEventListener('click', () => {
                selectedDishes[dish.category] = null;
                saveOrder();
                card.remove();
                updateOrder();
            });

            checkoutList.append(card);
            continue;
        }

        // Клик по кнопке тоже вызывает обработчик карточки.
        card.addEventListener('click', () => {
            selectedDishes[dish.category] = dish;
            saveOrder();
            updateOrder();
        });

        const list = document.getElementById(`${dish.category}-list`);
        const activeFilter = list.previousElementSibling.querySelector('.active');
        card.hidden = activeFilter !== null && dish.kind !== activeFilter.dataset.kind;
        list.append(card);
    }
}

// Обновление раздела «Ваш заказ».
function updateOrder() {
    const chosen = Object.values(selectedDishes).filter(
        dish => dish !== null
    );

    // Подсчёт стоимости выбранных блюд.
    const total = chosen.reduce(
        (sum, dish) => sum + dish.price,
        0
    );

    document.getElementById('order-total').textContent = `${total}₽`;

    if (checkoutList) {
        document.getElementById('checkout-empty').hidden = chosen.length !== 0;

        for (const category of Object.keys(selectedDishes)) {
            const dish = selectedDishes[category];
            document.getElementById(`selected-${category}`).textContent = dish
                ? `${dish.name} ${dish.price}₽`
                : (category === 'main' ? 'Не выбрано' : 'Не выбран');
        }

        return;
    }

    document.getElementById('checkout-panel').hidden = chosen.length === 0;
    const checkoutLink = document.getElementById('checkout-link');
    if (getComboError()) {
        checkoutLink.removeAttribute('href');
        checkoutLink.setAttribute('aria-disabled', 'true');
    } else {
        checkoutLink.href = 'checkout.html';
        checkoutLink.removeAttribute('aria-disabled');
    }

    // Выделение выбранных карточек.
    for (const card of document.querySelectorAll('.dish-block')) {
        const isSelected = chosen.some(
            dish => dish.keyword === card.dataset.dish
        );

        card.classList.toggle('selected', isSelected);

        card.querySelector('button').setAttribute(
            'aria-pressed',
            String(isSelected)
        );
    }
}

for (const filters of document.querySelectorAll('.dish-filters')) {
    for (const button of filters.querySelectorAll('button')) {
        button.addEventListener('click', () => {
            const wasActive = button.classList.contains('active');

            for (const filter of filters.querySelectorAll('button')) {
                filter.classList.remove('active');
            }

            if (!wasActive) {
                button.classList.add('active');
            }

            for (const card of filters.nextElementSibling.children) {
                const dish = dishes.find(item => item.keyword === card.dataset.dish);
                card.hidden = !wasActive && dish.kind !== button.dataset.kind;
            }
        });
    }
}

// Первоначальное отображение страницы.
loadDishes().then(() => {
    const ids = JSON.parse(localStorage.getItem(orderKey) || '[]');

    for (const dish of dishes) {
        if (ids.includes(dish.id)) {
            selectedDishes[dish.category] = dish;
        }
    }

    renderDishes();
    updateOrder();
}).catch(() => showNotification('Не удалось загрузить блюда'));



function showNotification(message) {
    const overlay = document.createElement('div');
    overlay.className = 'notification-overlay';

    const notification = document.createElement('div');
    notification.className = 'notification';

    const text = document.createElement('p');
    text.textContent = message;

    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Окей 👌';
    button.addEventListener('click', () => overlay.remove());

    notification.append(text, button);
    overlay.append(notification);
    document.body.append(overlay);
}

function getComboError() {
    const { soup, main, salad, drink, dessert } = selectedDishes;
    let message = '';

    if (!soup && !main && !salad && !drink && !dessert) {
        message = 'Ничего не выбрано. Выберите блюда для заказа';
    } else if (soup && !main && !salad) {
        message = 'Выберите главное блюдо/салат/стартер';
    } else if (salad && !soup && !main) {
        message = 'Выберите суп или главное блюдо';
    } else if (!soup && !main && !salad) {
        message = 'Выберите главное блюдо';
    } else if (!drink) {
        message = 'Выберите напиток';
    }

    return message;
}

orderForm?.addEventListener('submit', async event => {
    event.preventDefault();

    const submitButton = orderForm.querySelector('button[type="submit"]');
    if (submitButton.disabled) {
        return;
    }

    const message = getComboError();
    if (message) {
        showNotification(message);
        return;
    }

    const scheduled = orderForm.elements.delivery_type.value === 'by_time';
    const deliveryTime = orderForm.elements.delivery_time;
    deliveryTime.required = scheduled;
    if (!orderForm.reportValidity()) {
        return;
    }

    if (scheduled && deliveryTime.value < new Date().toLocaleTimeString('ru-RU', {
        timeZone: 'Europe/Moscow', hour: '2-digit', minute: '2-digit'
    })) {
        showNotification('Время доставки не может быть раньше текущего');
        return;
    }

    const data = new FormData(orderForm);
    if (!data.has('subscribe')) {
        data.set('subscribe', '0');
    }
    if (!scheduled) {
        data.delete('delivery_time');
    }

    const { soup, main, salad, drink, dessert } = selectedDishes;
    const orderDishes = { soup_id: soup, main_course_id: main, salad_id: salad, drink_id: drink, dessert_id: dessert };
    for (const [field, dish] of Object.entries(orderDishes)) {
        if (dish) {
            data.set(field, dish.id);
        }
    }

    submitButton.disabled = true;
    try {
        const response = await fetch(`${apiUrl}orders?api_key=${apiKey}`, {
            method: 'POST',
            body: data
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || result.error) {
            throw new Error(result.error || 'Не удалось оформить заказ');
        }
    } catch (error) {
        showNotification(error.message || 'Не удалось оформить заказ');
        return;
    } finally {
        submitButton.disabled = false;
    }

    localStorage.removeItem(orderKey);
    for (const category of Object.keys(selectedDishes)) {
        selectedDishes[category] = null;
    }
    checkoutList.replaceChildren();
    updateOrder();
    orderForm.reset();
    showNotification('Заказ успешно оформлен');
});
