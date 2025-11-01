class ElementsManager {
    constructor() {
        this.elements = [];
        this.tableBody = document.getElementById('tableBody');
        this.addButton = document.getElementById('addButton');
        this.saveButton = document.getElementById('saveButton');
        this.clearButton = document.getElementById('clearButton');
        this.elementNameInput = document.getElementById('elementName');
        this.elementValueInput = document.getElementById('elementValue');
        this.outputSection = document.getElementById('outputSection');
        this.jsonOutput = document.getElementById('jsonOutput');
        this.draggedItem = null;

        this.init();
    }

    init() {
        // Загрузка сохраненных данных
        this.loadFromLocalStorage();

        // Обработчики событий
        this.addButton.addEventListener('click', () => this.addElement());
        this.saveButton.addEventListener('click', () => this.saveElements());
        this.clearButton.addEventListener('click', () => this.clearAll());

        // Добавление по Enter
        this.elementNameInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addElement();
        });
        this.elementValueInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addElement();
        });

        // Инициализация drag and drop
        this.initDragAndDrop();

        // Обновление таблицы
        this.updateTable();
    }

    addElement() {
        const name = this.elementNameInput.value.trim();
        const value = this.elementValueInput.value.trim();

        if (!name || !value) {
            alert('Пожалуйста, заполните оба поля');
            return;
        }

        if (this.elements.some(el => el.name === name)) {
            alert('Элемент с таким названием уже существует');
            return;
        }

        const newElement = {
            id: Date.now(),
            name: name,
            value: value
        };

        this.elements.push(newElement);
        this.updateTable();
        this.clearInputs();
        this.saveToLocalStorage();
    }

    removeElement(id) {
        if (confirm('Вы уверены, что хотите удалить этот элемент?')) {
            this.elements = this.elements.filter(el => el.id !== id);
            this.updateTable();
            this.saveToLocalStorage();
        }
    }

    moveElementUp(index) {
        if (index > 0) {
            [this.elements[index], this.elements[index - 1]] = 
            [this.elements[index - 1], this.elements[index]];
            this.updateTable();
            this.saveToLocalStorage();
        }
    }

    moveElementDown(index) {
        if (index < this.elements.length - 1) {
            [this.elements[index], this.elements[index + 1]] = 
            [this.elements[index + 1], this.elements[index]];
            this.updateTable();
            this.saveToLocalStorage();
        }
    }

    updateTable() {
        this.tableBody.innerHTML = '';

        if (this.elements.length === 0) {
            this.tableBody.innerHTML = `
                <tr>
                    <td colspan="5" class="empty-state">
                        <p>Нет элементов</p>
                        <small>Добавьте первый элемент используя форму ниже</small>
                    </td>
                </tr>
            `;
            return;
        }

        this.elements.forEach((element, index) => {
            const row = document.createElement('tr');
            row.draggable = true;
            row.dataset.id = element.id;
            row.dataset.index = index;
            
            row.innerHTML = `
                <td>${this.escapeHtml(element.name)}</td>
                <td>${this.escapeHtml(element.value)}</td>
                <td>
                    <div class="action-buttons">
                        <button class="action-btn btn-up" onclick="elementsManager.moveElementUp(${index})" 
                                ${index === 0 ? 'disabled' : ''}>↑</button>
                        <button class="action-btn btn-down" onclick="elementsManager.moveElementDown(${index})" 
                                ${index === this.elements.length - 1 ? 'disabled' : ''}>↓</button>
                        <button class="action-btn btn-delete" onclick="elementsManager.removeElement(${element.id})">×</button>
                    </div>
                </td>
            `;

            // Drag and drop события
            row.addEventListener('dragstart', (e) => this.handleDragStart(e, index));
            row.addEventListener('dragover', (e) => this.handleDragOver(e));
            row.addEventListener('drop', (e) => this.handleDrop(e, index));
            row.addEventListener('dragenter', (e) => this.handleDragEnter(e));
            row.addEventListener('dragleave', (e) => this.handleDragLeave(e));

            this.tableBody.appendChild(row);
        });
    }

    initDragAndDrop() {
        this.tableBody.addEventListener('dragover', (e) => {
            e.preventDefault();
        });

        this.tableBody.addEventListener('drop', (e) => {
            e.preventDefault();
            if (this.draggedItem !== null) {
                this.draggedItem.classList.remove('dragging');
            }
        });
    }

    handleDragStart(e, index) {
        this.draggedItem = e.target.closest('tr');
        this.draggedItem.classList.add('dragging');
        e.dataTransfer.setData('text/plain', index);
    }

    handleDragOver(e) {
        e.preventDefault();
    }

    handleDrop(e, targetIndex) {
        e.preventDefault();
        const draggedIndex = parseInt(e.dataTransfer.getData('text/plain'));
        
        if (draggedIndex !== targetIndex) {
            // Перемещаем элемент
            const [draggedElement] = this.elements.splice(draggedIndex, 1);
            this.elements.splice(targetIndex, 0, draggedElement);
            
            this.updateTable();
            this.saveToLocalStorage();
        }
        
        if (this.draggedItem) {
            this.draggedItem.classList.remove('dragging');
            this.draggedItem = null;
        }
    }

    handleDragEnter(e) {
        e.preventDefault();
        const targetRow = e.target.closest('tr');
        if (targetRow && targetRow !== this.draggedItem) {
            targetRow.classList.add('drop-zone');
        }
    }

    handleDragLeave(e) {
        const targetRow = e.target.closest('tr');
        if (targetRow) {
            targetRow.classList.remove('drop-zone');
        }
    }

    saveElements() {
        if (this.elements.length === 0) {
            alert('Нет элементов для сохранения');
            return;
        }

        // Создаем JSON с сохранением ТОЧНОГО порядка элементов
        let jsonString = '{\n';
        this.elements.forEach((el, index) => {
            jsonString += `    "${el.name}": "${el.value}"`;
            if (index < this.elements.length - 1) {
                jsonString += ',\n';
            } else {
                jsonString += '\n';
            }
        });
        jsonString += '}';

        this.jsonOutput.textContent = jsonString;
        this.outputSection.style.display = 'block';

        // Показываем уведомление
        this.showNotification('Данные успешно сохранены!');
    }

    clearAll() {
        if (this.elements.length === 0) {
            alert('Нет элементов для очистки');
            return;
        }

        if (confirm('Вы уверены, что хотите удалить все элементы?')) {
            this.elements = [];
            this.updateTable();
            this.outputSection.style.display = 'none';
            localStorage.removeItem('elementsData');
            this.showNotification('Все элементы удалены');
        }
    }

    clearInputs() {
        this.elementNameInput.value = '';
        this.elementValueInput.value = '';
        this.elementNameInput.focus();
    }

    saveToLocalStorage() {
        const data = JSON.stringify(this.elements);
        localStorage.setItem('elementsData', data);
    }

    loadFromLocalStorage() {
        const savedData = localStorage.getItem('elementsData');
        if (savedData) {
            try {
                this.elements = JSON.parse(savedData);
            } catch (e) {
                console.error('Ошибка загрузки данных:', e);
                this.elements = [];
            }
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showNotification(message) {
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #27ae60;
            color: white;
            padding: 1rem 2rem;
            border-radius: 6px;
            box-shadow: 0 4px 15px rgba(0,0,0,0.2);
            z-index: 1000;
            animation: slideInRight 0.3s ease;
        `;
        notification.textContent = message;

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }
}

// Инициализация при загрузке страницы
let elementsManager;
document.addEventListener('DOMContentLoaded', () => {
    elementsManager = new ElementsManager();
});