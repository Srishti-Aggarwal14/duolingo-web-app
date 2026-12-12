"""Idempotent database seeder for the Spanish course, exercises, achievements, and learners."""

import json
from datetime import date, datetime, timedelta, timezone
from sqlalchemy.orm import Session

from app.models import (
    Course,
    Exercise,
    Lesson,
    Skill,
    Unit,
    User,
    UserAchievement,
    UserLessonCompletion,
    UserSkillProgress,
    XPLog,
)


def _ex(
    order: int,
    ex_type: str,
    prompt: str,
    target_text: str,
    speech_text: str,
    character_name: str,
    hint_tokens: list[dict[str, str]],
    options: dict,
    correct_answer: dict,
    explanation: str,
) -> dict:
    return {
        "order_index": order,
        "exercise_type": ex_type,
        "prompt": prompt,
        "target_text": target_text,
        "speech_text": speech_text,
        "character_name": character_name,
        "hint_tokens_json": json.dumps(hint_tokens),
        "options_json": json.dumps(options),
        "correct_answer_json": json.dumps(correct_answer),
        "explanation": explanation,
    }


def seed_database(db: Session) -> None:
    """Populate initial course data and sample learners if the database is empty."""
    if db.query(Course).first() is not None:
        return

    course = Course(
        slug="spanish-en",
        title="Spanish",
        language_code="es",
        flag_emoji="🇪🇸",
        description="Learn Spanish with bite-sized lessons, interactive exercises, and daily streaks.",
    )
    db.add(course)
    db.flush()

    units_data = [
        {
            "order_index": 1,
            "title": "Unit 1",
            "description": "Form basic sentences, greet people",
            "color_hex": "#58CC02",
            "shadow_hex": "#46A302",
            "guidebook": {
                "summary": "Learn essential Spanish greetings, pronouns, and how to say who you are.",
                "tips": [
                    "In Spanish, nouns have grammatical gender: 'el' for masculine (el hombre) and 'la' for feminine (la mujer).",
                    "Use 'yo soy' for 'I am' when introducing yourself or describing permanent traits.",
                    "Questions always start with an upside-down question mark (¿) and end with (?).",
                ],
                "key_phrases": [
                    {"spanish": "Hola, ¿cómo estás?", "english": "Hello, how are you?", "note": "Casual greeting"},
                    {"spanish": "Yo soy una mujer.", "english": "I am a woman.", "note": "soy = I am"},
                    {"spanish": "Mucho gusto.", "english": "Nice to meet you.", "note": "Literally: much pleasure"},
                    {"spanish": "Buenos días", "english": "Good morning", "note": "Used until noon"},
                ],
            },
            "skills": [
                {
                    "order_index": 1,
                    "title": "Basics 1",
                    "description": "Learn foundational nouns and 'I am'",
                    "icon_name": "star",
                    "node_type": "lesson",
                    "xp_reward": 15,
                    "lessons": [
                        {
                            "lesson_index": 1,
                            "title": "Men, Women & Coffee",
                            "xp_reward": 15,
                            "exercises": [
                                _ex(
                                    1,
                                    "multiple_choice",
                                    "Which one of these is 'the coffee'?",
                                    "",
                                    "el café",
                                    "duo",
                                    [],
                                    {
                                        "choices": [
                                            {"id": "a", "text": "el café", "icon": "☕", "translation": "the coffee"},
                                            {"id": "b", "text": "el agua", "icon": "💧", "translation": "the water"},
                                            {"id": "c", "text": "la leche", "icon": "🥛", "translation": "the milk"},
                                            {"id": "d", "text": "el pan", "icon": "🍞", "translation": "the bread"},
                                        ]
                                    },
                                    {"answer_id": "a", "display": "el café"},
                                    "'el café' means 'the coffee'.",
                                ),
                                _ex(
                                    2,
                                    "word_bank",
                                    "Translate this sentence",
                                    "Yo soy un hombre.",
                                    "Yo soy un hombre.",
                                    "eddy",
                                    [
                                        {"word": "Yo", "hint": "I"},
                                        {"word": "soy", "hint": "am"},
                                        {"word": "un", "hint": "a"},
                                        {"word": "hombre", "hint": "man"},
                                    ],
                                    {"words": ["I", "am", "a", "man", "woman", "she", "coffee", "the"]},
                                    {"accepted": ["I am a man"], "display": "I am a man."},
                                    "'Yo soy' means 'I am', and 'un hombre' means 'a man'.",
                                ),
                                _ex(
                                    3,
                                    "match_pairs",
                                    "Tap the matching pairs",
                                    "",
                                    "",
                                    "duo",
                                    [],
                                    {
                                        "pairs": [
                                            {"left": "el hombre", "right": "the man"},
                                            {"left": "la mujer", "right": "the woman"},
                                            {"left": "el café", "right": "the coffee"},
                                            {"left": "el pan", "right": "the bread"},
                                        ]
                                    },
                                    {
                                        "pairs": {
                                            "el hombre": "the man",
                                            "la mujer": "the woman",
                                            "el café": "the coffee",
                                            "el pan": "the bread",
                                        }
                                    },
                                    "Remember: 'el' is masculine and 'la' is feminine!",
                                ),
                                _ex(
                                    4,
                                    "fill_blank",
                                    "Complete the sentence",
                                    "Ella ___ una mujer.",
                                    "Ella es una mujer.",
                                    "bea",
                                    [{"word": "Ella", "hint": "She"}],
                                    {"choices": ["es", "soy", "un", "el"]},
                                    {"answer": "es", "display": "Ella es una mujer."},
                                    "Use 'es' for he/she is (él es / ella es).",
                                ),
                                _ex(
                                    5,
                                    "type_answer",
                                    "Write this in English",
                                    "Tú eres un niño.",
                                    "Tú eres un niño.",
                                    "junior",
                                    [
                                        {"word": "Tú", "hint": "You"},
                                        {"word": "eres", "hint": "are"},
                                        {"word": "un", "hint": "a"},
                                        {"word": "niño", "hint": "boy"},
                                    ],
                                    {"placeholder": "Type in English"},
                                    {"accepted": ["You are a boy", "You're a boy"], "display": "You are a boy."},
                                    "'Tú eres' means 'You are'.",
                                ),
                            ],
                        },
                        {
                            "lesson_index": 2,
                            "title": "Water, Milk & Apples",
                            "xp_reward": 15,
                            "exercises": [
                                _ex(
                                    1,
                                    "multiple_choice",
                                    "How do you say 'the apple'?",
                                    "",
                                    "la manzana",
                                    "lily",
                                    [],
                                    {
                                        "choices": [
                                            {"id": "a", "text": "la manzana", "icon": "🍎"},
                                            {"id": "b", "text": "el niño", "icon": "👦"},
                                            {"id": "c", "text": "la niña", "icon": "👧"},
                                            {"id": "d", "text": "el té", "icon": "🍵"},
                                        ]
                                    },
                                    {"answer_id": "a", "display": "la manzana"},
                                    "'la manzana' means 'the apple'.",
                                ),
                                _ex(
                                    2,
                                    "word_bank",
                                    "Translate this sentence",
                                    "Él bebe leche.",
                                    "Él bebe leche.",
                                    "zari",
                                    [
                                        {"word": "Él", "hint": "He"},
                                        {"word": "bebe", "hint": "drinks"},
                                        {"word": "leche", "hint": "milk"},
                                    ],
                                    {"words": ["He", "drinks", "milk", "eats", "water", "She", "bread"]},
                                    {"accepted": ["He drinks milk"], "display": "He drinks milk."},
                                    "'bebe' comes from 'beber' (to drink).",
                                ),
                                _ex(
                                    3,
                                    "fill_blank",
                                    "Complete the sentence",
                                    "Yo ___ una manzana.",
                                    "Yo como una manzana.",
                                    "duo",
                                    [],
                                    {"choices": ["como", "bebe", "eres", "es"]},
                                    {"answer": "como", "display": "Yo como una manzana."},
                                    "'Yo como' means 'I eat'.",
                                ),
                                _ex(
                                    4,
                                    "match_pairs",
                                    "Tap the matching pairs",
                                    "",
                                    "",
                                    "duo",
                                    [],
                                    {
                                        "pairs": [
                                            {"left": "agua", "right": "water"},
                                            {"left": "leche", "right": "milk"},
                                            {"left": "manzana", "right": "apple"},
                                            {"left": "niña", "right": "girl"},
                                        ]
                                    },
                                    {
                                        "pairs": {
                                            "agua": "water",
                                            "leche": "milk",
                                            "manzana": "apple",
                                            "niña": "girl",
                                        }
                                    },
                                    "Great job matching everyday food and people nouns!",
                                ),
                                _ex(
                                    5,
                                    "type_answer",
                                    "Write this in Spanish",
                                    "I drink water.",
                                    "Yo bebo agua.",
                                    "oscar",
                                    [
                                        {"word": "I", "hint": "Yo"},
                                        {"word": "drink", "hint": "bebo"},
                                        {"word": "water", "hint": "agua"},
                                    ],
                                    {"placeholder": "Type in Spanish"},
                                    {"accepted": ["Yo bebo agua", "Bebo agua"], "display": "Yo bebo agua."},
                                    "In Spanish, you can say 'Yo bebo agua' or simply 'Bebo agua'.",
                                ),
                            ],
                        },
                    ],
                },
                {
                    "order_index": 2,
                    "title": "Greetings",
                    "description": "Say hello, goodbye, and ask how someone is",
                    "icon_name": "chat",
                    "node_type": "lesson",
                    "xp_reward": 15,
                    "lessons": [
                        {
                            "lesson_index": 1,
                            "title": "Hello & Good Morning",
                            "xp_reward": 15,
                            "exercises": [
                                _ex(
                                    1,
                                    "multiple_choice",
                                    "What does 'Buenos días' mean?",
                                    "Buenos días",
                                    "Buenos días",
                                    "duo",
                                    [],
                                    {
                                        "choices": [
                                            {"id": "a", "text": "Good night", "icon": "🌙"},
                                            {"id": "b", "text": "Good morning", "icon": "☀️"},
                                            {"id": "c", "text": "See you later", "icon": "👋"},
                                            {"id": "d", "text": "Thank you", "icon": "🙏"},
                                        ]
                                    },
                                    {"answer_id": "b", "display": "Good morning"},
                                    "'Buenos días' is used to say 'Good morning'.",
                                ),
                                _ex(
                                    2,
                                    "word_bank",
                                    "Translate this sentence",
                                    "Hola, ¿cómo estás?",
                                    "Hola, ¿cómo estás?",
                                    "zari",
                                    [
                                        {"word": "Hola", "hint": "Hello"},
                                        {"word": "¿cómo", "hint": "how"},
                                        {"word": "estás?", "hint": "are you"},
                                    ],
                                    {"words": ["Hello", "how", "are", "you", "good", "bye", "morning"]},
                                    {"accepted": ["Hello how are you"], "display": "Hello, how are you?"},
                                    "Use '¿cómo estás?' to ask a friend how they are doing.",
                                ),
                                _ex(
                                    3,
                                    "fill_blank",
                                    "Complete the greeting",
                                    "¡Muchas ___, amigo!",
                                    "¡Muchas gracias, amigo!",
                                    "eddy",
                                    [],
                                    {"choices": ["gracias", "noches", "hola", "gusto"]},
                                    {"answer": "gracias", "display": "¡Muchas gracias, amigo!"},
                                    "'Muchas gracias' means 'Thank you very much'.",
                                ),
                                _ex(
                                    4,
                                    "match_pairs",
                                    "Tap the matching pairs",
                                    "",
                                    "",
                                    "duo",
                                    [],
                                    {
                                        "pairs": [
                                            {"left": "Hola", "right": "Hello"},
                                            {"left": "Adiós", "right": "Goodbye"},
                                            {"left": "Por favor", "right": "Please"},
                                            {"left": "Gracias", "right": "Thank you"},
                                        ]
                                    },
                                    {
                                        "pairs": {
                                            "Hola": "Hello",
                                            "Adiós": "Goodbye",
                                            "Por favor": "Please",
                                            "Gracias": "Thank you",
                                        }
                                    },
                                    "Polite essentials go a long way in Spanish!",
                                ),
                                _ex(
                                    5,
                                    "type_answer",
                                    "Write this in Spanish",
                                    "Good night, goodbye!",
                                    "Buenas noches, adiós.",
                                    "lily",
                                    [
                                        {"word": "Good night", "hint": "Buenas noches"},
                                        {"word": "goodbye", "hint": "adiós"},
                                    ],
                                    {"placeholder": "Type in Spanish"},
                                    {"accepted": ["Buenas noches adios", "Buenas noches, adiós"], "display": "Buenas noches, adiós."},
                                    "'Buenas noches' means 'Good evening' or 'Good night'.",
                                ),
                            ],
                        },
                        {
                            "lesson_index": 2,
                            "title": "Nice to Meet You",
                            "xp_reward": 15,
                            "exercises": [
                                _ex(
                                    1,
                                    "word_bank",
                                    "Translate this sentence",
                                    "Mucho gusto, me llamo Ana.",
                                    "Mucho gusto, me llamo Ana.",
                                    "bea",
                                    [
                                        {"word": "Mucho gusto", "hint": "Nice to meet you"},
                                        {"word": "me llamo", "hint": "my name is"},
                                    ],
                                    {"words": ["Nice", "to", "meet", "you", "my", "name", "is", "Ana", "hello"]},
                                    {"accepted": ["Nice to meet you my name is Ana"], "display": "Nice to meet you, my name is Ana."},
                                    "'Me llamo...' literally means 'I call myself...' and is used for 'My name is...'.",
                                ),
                                _ex(
                                    2,
                                    "multiple_choice",
                                    "How do you respond to '¿Cómo estás?'?",
                                    "¿Cómo estás?",
                                    "¿Cómo estás?",
                                    "junior",
                                    [],
                                    {
                                        "choices": [
                                            {"id": "a", "text": "Estoy muy bien, gracias.", "icon": "😊"},
                                            {"id": "b", "text": "Yo como pan.", "icon": "🍞"},
                                            {"id": "c", "text": "Es una manzana.", "icon": "🍎"},
                                            {"id": "d", "text": "Buenos días.", "icon": "☀️"},
                                        ]
                                    },
                                    {"answer_id": "a", "display": "Estoy muy bien, gracias."},
                                    "'Estoy muy bien' means 'I am very well'.",
                                ),
                                _ex(
                                    3,
                                    "fill_blank",
                                    "Complete the dialogue",
                                    "¡Hasta ___, Sofía!",
                                    "¡Hasta luego, Sofía!",
                                    "duo",
                                    [],
                                    {"choices": ["luego", "gusto", "noches", "perdón"]},
                                    {"answer": "luego", "display": "¡Hasta luego, Sofía!"},
                                    "'Hasta luego' means 'See you later'.",
                                ),
                                _ex(
                                    4,
                                    "type_answer",
                                    "Write this in English",
                                    "Perdón, ¿hablas inglés?",
                                    "Perdón, ¿hablas inglés?",
                                    "oscar",
                                    [
                                        {"word": "Perdón", "hint": "Excuse me / Sorry"},
                                        {"word": "hablas", "hint": "do you speak"},
                                        {"word": "inglés", "hint": "English"},
                                    ],
                                    {"placeholder": "Type in English"},
                                    {
                                        "accepted": [
                                            "Excuse me do you speak English",
                                            "Sorry do you speak English",
                                            "Pardon do you speak English",
                                        ],
                                        "display": "Excuse me, do you speak English?",
                                    },
                                    "'Perdón' works for 'Excuse me' or 'Sorry'.",
                                ),
                            ],
                        },
                    ],
                },
                {
                    "order_index": 3,
                    "title": "Bonus Chest",
                    "description": "Open this chest to collect extra gems!",
                    "icon_name": "chest",
                    "node_type": "chest",
                    "xp_reward": 0,
                    "lessons": [],
                },
                {
                    "order_index": 4,
                    "title": "Phrases",
                    "description": "Use polite expressions and everyday phrases",
                    "icon_name": "book",
                    "node_type": "lesson",
                    "xp_reward": 20,
                    "lessons": [
                        {
                            "lesson_index": 1,
                            "title": "Yes, No & Excuse Me",
                            "xp_reward": 20,
                            "exercises": [
                                _ex(
                                    1,
                                    "multiple_choice",
                                    "Which sentence means 'I am sorry'?",
                                    "",
                                    "Lo siento",
                                    "lily",
                                    [],
                                    {
                                        "choices": [
                                            {"id": "a", "text": "Lo siento", "icon": "😔"},
                                            {"id": "b", "text": "De nada", "icon": "🙌"},
                                            {"id": "c", "text": "Por supuesto", "icon": "👍"},
                                            {"id": "d", "text": "Salud", "icon": "🤧"},
                                        ]
                                    },
                                    {"answer_id": "a", "display": "Lo siento"},
                                    "'Lo siento' means 'I am sorry'. 'De nada' means 'You're welcome'.",
                                ),
                                _ex(
                                    2,
                                    "word_bank",
                                    "Translate this sentence",
                                    "Sí, hablo un poco de español.",
                                    "Sí, hablo un poco de español.",
                                    "duo",
                                    [
                                        {"word": "Sí", "hint": "Yes"},
                                        {"word": "hablo", "hint": "I speak"},
                                        {"word": "un poco de", "hint": "a little"},
                                        {"word": "español", "hint": "Spanish"},
                                    ],
                                    {"words": ["Yes", "I", "speak", "a", "little", "Spanish", "English", "no"]},
                                    {"accepted": ["Yes I speak a little Spanish"], "display": "Yes, I speak a little Spanish."},
                                    "'un poco de' means 'a little bit of'.",
                                ),
                                _ex(
                                    3,
                                    "match_pairs",
                                    "Tap the matching pairs",
                                    "",
                                    "",
                                    "duo",
                                    [],
                                    {
                                        "pairs": [
                                            {"left": "De nada", "right": "You're welcome"},
                                            {"left": "No entiendo", "right": "I don't understand"},
                                            {"left": "Lo siento", "right": "I'm sorry"},
                                            {"left": "Salud", "right": "Bless you"},
                                        ]
                                    },
                                    {
                                        "pairs": {
                                            "De nada": "You're welcome",
                                            "No entiendo": "I don't understand",
                                            "Lo siento": "I'm sorry",
                                            "Salud": "Bless you",
                                        }
                                    },
                                    "Essential conversational survival phrases!",
                                ),
                                _ex(
                                    4,
                                    "fill_blank",
                                    "Complete the sentence",
                                    "No ___, por favor habla más despacio.",
                                    "No entiendo, por favor habla más despacio.",
                                    "zari",
                                    [],
                                    {"choices": ["entiendo", "bebe", "soy", "gracias"]},
                                    {"answer": "entiendo", "display": "No entiendo, por favor habla más despacio."},
                                    "'No entiendo' means 'I don't understand'.",
                                ),
                                _ex(
                                    5,
                                    "type_answer",
                                    "Write this in Spanish",
                                    "Thank you, you're welcome.",
                                    "Gracias, de nada.",
                                    "eddy",
                                    [
                                        {"word": "Thank you", "hint": "Gracias"},
                                        {"word": "you're welcome", "hint": "de nada"},
                                    ],
                                    {"placeholder": "Type in Spanish"},
                                    {"accepted": ["Gracias de nada", "Gracias, de nada"], "display": "Gracias, de nada."},
                                    "'Gracias, de nada' is a classic polite exchange.",
                                ),
                            ],
                        }
                    ],
                },
            ],
        },
        {
            "order_index": 2,
            "title": "Unit 2",
            "description": "Order at a café, talk about family",
            "color_hex": "#CE82FF",
            "shadow_hex": "#A560E8",
            "guidebook": {
                "summary": "Order food politely in a restaurant and talk about your family members.",
                "tips": [
                    "Use 'Quiero...' (I want...) or the more polite 'Quisiera...' (I would like...) when ordering.",
                    "In Spanish, possessive 'my' is 'mi' for singular nouns (mi madre) and 'mis' for plural nouns (mis padres).",
                ],
                "key_phrases": [
                    {"spanish": "Un café con leche, por favor.", "english": "A coffee with milk, please."},
                    {"spanish": "La cuenta, por favor.", "english": "The bill, please."},
                    {"spanish": "Mi hermano vive en Madrid.", "english": "My brother lives in Madrid."},
                ],
            },
            "skills": [
                {
                    "order_index": 1,
                    "title": "At the Café",
                    "description": "Order drinks, food, and ask for the check",
                    "icon_name": "utensils",
                    "node_type": "lesson",
                    "xp_reward": 20,
                    "lessons": [
                        {
                            "lesson_index": 1,
                            "title": "Ordering Coffee & Tea",
                            "xp_reward": 20,
                            "exercises": [
                                _ex(
                                    1,
                                    "multiple_choice",
                                    "How do you ask for the check?",
                                    "",
                                    "La cuenta, por favor.",
                                    "oscar",
                                    [],
                                    {
                                        "choices": [
                                            {"id": "a", "text": "La cuenta, por favor.", "icon": "🧾"},
                                            {"id": "b", "text": "El menú del día.", "icon": "📋"},
                                            {"id": "c", "text": "Una mesa para dos.", "icon": "🪑"},
                                            {"id": "d", "text": "El desayuno.", "icon": "🥐"},
                                        ]
                                    },
                                    {"answer_id": "a", "display": "La cuenta, por favor."},
                                    "'La cuenta' means 'the check / the bill'.",
                                ),
                                _ex(
                                    2,
                                    "word_bank",
                                    "Translate this sentence",
                                    "Quiero un té con azúcar, por favor.",
                                    "Quiero un té con azúcar, por favor.",
                                    "bea",
                                    [
                                        {"word": "Quiero", "hint": "I want"},
                                        {"word": "té", "hint": "tea"},
                                        {"word": "con", "hint": "with"},
                                        {"word": "azúcar", "hint": "sugar"},
                                    ],
                                    {"words": ["I", "want", "a", "tea", "with", "sugar", "please", "milk", "coffee"]},
                                    {"accepted": ["I want a tea with sugar please"], "display": "I want a tea with sugar, please."},
                                    "'con azúcar' means 'with sugar'.",
                                ),
                                _ex(
                                    3,
                                    "fill_blank",
                                    "Complete the order",
                                    "Una ___ para dos, por favor.",
                                    "Una mesa para dos, por favor.",
                                    "duo",
                                    [],
                                    {"choices": ["mesa", "silla", "cuenta", "agua"]},
                                    {"answer": "mesa", "display": "Una mesa para dos, por favor."},
                                    "'Una mesa para dos' means 'A table for two'.",
                                ),
                                _ex(
                                    4,
                                    "match_pairs",
                                    "Tap the matching pairs",
                                    "",
                                    "",
                                    "duo",
                                    [],
                                    {
                                        "pairs": [
                                            {"left": "el té", "right": "the tea"},
                                            {"left": "la mesa", "right": "the table"},
                                            {"left": "la cuenta", "right": "the bill"},
                                            {"left": "el azúcar", "right": "the sugar"},
                                        ]
                                    },
                                    {
                                        "pairs": {
                                            "el té": "the tea",
                                            "la mesa": "the table",
                                            "la cuenta": "the bill",
                                            "el azúcar": "the sugar",
                                        }
                                    },
                                    "You're ready to visit a café in Madrid!",
                                ),
                                _ex(
                                    5,
                                    "type_answer",
                                    "Write this in Spanish",
                                    "A coffee with milk, please.",
                                    "Un café con leche, por favor.",
                                    "eddy",
                                    [
                                        {"word": "coffee", "hint": "café"},
                                        {"word": "milk", "hint": "leche"},
                                    ],
                                    {"placeholder": "Type in Spanish"},
                                    {"accepted": ["Un cafe con leche por favor", "Un café con leche, por favor"], "display": "Un café con leche, por favor."},
                                    "'Café con leche' is a beloved Spanish staple!",
                                ),
                            ],
                        }
                    ],
                },
                {
                    "order_index": 2,
                    "title": "Family",
                    "description": "Talk about parents, siblings, and pets",
                    "icon_name": "users",
                    "node_type": "lesson",
                    "xp_reward": 20,
                    "lessons": [
                        {
                            "lesson_index": 1,
                            "title": "My Family",
                            "xp_reward": 20,
                            "exercises": [
                                _ex(
                                    1,
                                    "multiple_choice",
                                    "Which word means 'my sister'?",
                                    "",
                                    "mi hermana",
                                    "zari",
                                    [],
                                    {
                                        "choices": [
                                            {"id": "a", "text": "mi hermano", "icon": "👦"},
                                            {"id": "b", "text": "mi hermana", "icon": "👧"},
                                            {"id": "c", "text": "mi madre", "icon": "👩"},
                                            {"id": "d", "text": "mi padre", "icon": "👨"},
                                        ]
                                    },
                                    {"answer_id": "b", "display": "mi hermana"},
                                    "'hermano' is brother and 'hermana' is sister.",
                                ),
                                _ex(
                                    2,
                                    "word_bank",
                                    "Translate this sentence",
                                    "Mi familia tiene un perro.",
                                    "Mi familia tiene un perro.",
                                    "junior",
                                    [
                                        {"word": "tiene", "hint": "has"},
                                        {"word": "perro", "hint": "dog"},
                                    ],
                                    {"words": ["My", "family", "has", "a", "dog", "cat", "brother", "two"]},
                                    {"accepted": ["My family has a dog"], "display": "My family has a dog."},
                                    "'tiene' means 'has' (from tener).",
                                ),
                                _ex(
                                    3,
                                    "fill_blank",
                                    "Complete the sentence",
                                    "___ padres viven en México.",
                                    "Mis padres viven en México.",
                                    "duo",
                                    [],
                                    {"choices": ["Mis", "Mi", "Tu", "El"]},
                                    {"answer": "Mis", "display": "Mis padres viven en México."},
                                    "Use plural 'Mis' before plural nouns like 'padres' (parents).",
                                ),
                                _ex(
                                    4,
                                    "type_answer",
                                    "Write this in English",
                                    "Tengo dos hermanos y un gato.",
                                    "Tengo dos hermanos y un gato.",
                                    "lily",
                                    [
                                        {"word": "Tengo", "hint": "I have"},
                                        {"word": "dos", "hint": "two"},
                                        {"word": "gato", "hint": "cat"},
                                    ],
                                    {"placeholder": "Type in English"},
                                    {"accepted": ["I have two brothers and a cat", "I have two siblings and a cat"], "display": "I have two brothers and a cat."},
                                    "'hermanos' can mean brothers or siblings!",
                                ),
                            ],
                        }
                    ],
                },
                {
                    "order_index": 3,
                    "title": "Unit 2 Chest",
                    "description": "Bonus gems for completing Unit 2!",
                    "icon_name": "chest",
                    "node_type": "chest",
                    "xp_reward": 0,
                    "lessons": [],
                },
                {
                    "order_index": 4,
                    "title": "Unit 2 Review",
                    "description": "Prove your mastery of Unit 2",
                    "icon_name": "trophy",
                    "node_type": "trophy",
                    "xp_reward": 30,
                    "lessons": [
                        {
                            "lesson_index": 1,
                            "title": "Unit 2 Mastery Challenge",
                            "xp_reward": 30,
                            "exercises": [
                                _ex(
                                    1,
                                    "word_bank",
                                    "Translate this sentence",
                                    "Mi madre bebe té y mi padre bebe café.",
                                    "Mi madre bebe té y mi padre bebe café.",
                                    "duo",
                                    [],
                                    {"words": ["My", "mother", "drinks", "tea", "and", "my", "father", "drinks", "coffee", "water"]},
                                    {"accepted": ["My mother drinks tea and my father drinks coffee"], "display": "My mother drinks tea and my father drinks coffee."},
                                    "Notice how 'y' connects two clauses cleanly.",
                                ),
                                _ex(
                                    2,
                                    "match_pairs",
                                    "Tap the matching pairs",
                                    "",
                                    "",
                                    "duo",
                                    [],
                                    {
                                        "pairs": [
                                            {"left": "el perro", "right": "the dog"},
                                            {"left": "el gato", "right": "the cat"},
                                            {"left": "la madre", "right": "the mother"},
                                            {"left": "el padre", "right": "the father"},
                                        ]
                                    },
                                    {
                                        "pairs": {
                                            "el perro": "the dog",
                                            "el gato": "the cat",
                                            "la madre": "the mother",
                                            "el padre": "the father",
                                        }
                                    },
                                    "Clean match!",
                                ),
                                _ex(
                                    3,
                                    "type_answer",
                                    "Write this in Spanish",
                                    "The bill, please.",
                                    "La cuenta, por favor.",
                                    "oscar",
                                    [],
                                    {"placeholder": "Type in Spanish"},
                                    {"accepted": ["La cuenta por favor", "La cuenta, por favor"], "display": "La cuenta, por favor."},
                                    "You've mastered Unit 2!",
                                ),
                            ],
                        }
                    ],
                },
            ],
        },
        {
            "order_index": 3,
            "title": "Unit 3",
            "description": "Navigate travel & daily routines",
            "color_hex": "#00CD9C",
            "shadow_hex": "#00A37C",
            "guidebook": {
                "summary": "Ask for directions, book tickets, and describe your daily routine.",
                "tips": [
                    "Use '¿Dónde está...?' (Where is...?) to ask for locations.",
                    "Irregular verb 'ir' (to go): yo voy, tú vas, él/ella va.",
                ],
                "key_phrases": [
                    {"spanish": "¿Dónde está la estación?", "english": "Where is the station?"},
                    {"spanish": "Voy al aeropuerto.", "english": "I am going to the airport."},
                    {"spanish": "El tren sale a las ocho.", "english": "The train leaves at eight."},
                ],
            },
            "skills": [
                {
                    "order_index": 1,
                    "title": "Travel",
                    "description": "Airports, trains, and asking for directions",
                    "icon_name": "plane",
                    "node_type": "lesson",
                    "xp_reward": 25,
                    "lessons": [
                        {
                            "lesson_index": 1,
                            "title": "At the Station",
                            "xp_reward": 25,
                            "exercises": [
                                _ex(
                                    1,
                                    "multiple_choice",
                                    "Which word means 'the airport'?",
                                    "",
                                    "el aeropuerto",
                                    "eddy",
                                    [],
                                    {
                                        "choices": [
                                            {"id": "a", "text": "el tren", "icon": "🚆"},
                                            {"id": "b", "text": "el aeropuerto", "icon": "✈️"},
                                            {"id": "c", "text": "el hotel", "icon": "🏨"},
                                            {"id": "d", "text": "el pasaporte", "icon": "🛂"},
                                        ]
                                    },
                                    {"answer_id": "b", "display": "el aeropuerto"},
                                    "'el aeropuerto' means 'the airport'.",
                                ),
                                _ex(
                                    2,
                                    "word_bank",
                                    "Translate this sentence",
                                    "¿Dónde está la estación de tren?",
                                    "¿Dónde está la estación de tren?",
                                    "bea",
                                    [
                                        {"word": "¿Dónde", "hint": "Where"},
                                        {"word": "está", "hint": "is"},
                                        {"word": "estación", "hint": "station"},
                                    ],
                                    {"words": ["Where", "is", "the", "train", "station", "airport", "ticket", "bus"]},
                                    {"accepted": ["Where is the train station"], "display": "Where is the train station?"},
                                    "Always use 'estar' (está) for locations!",
                                ),
                                _ex(
                                    3,
                                    "fill_blank",
                                    "Complete the sentence",
                                    "Necesito mi ___ para viajar.",
                                    "Necesito mi pasaporte para viajar.",
                                    "duo",
                                    [],
                                    {"choices": ["pasaporte", "agua", "hermano", "luego"]},
                                    {"answer": "pasaporte", "display": "Necesito mi pasaporte para viajar."},
                                    "'pasaporte' = passport, 'para viajar' = to travel.",
                                ),
                                _ex(
                                    4,
                                    "type_answer",
                                    "Write this in Spanish",
                                    "Where is the hotel?",
                                    "¿Dónde está el hotel?",
                                    "zari",
                                    [],
                                    {"placeholder": "Type in Spanish"},
                                    {"accepted": ["Donde esta el hotel", "¿Dónde está el hotel?"], "display": "¿Dónde está el hotel?"},
                                    "Remember 'está' for location!",
                                ),
                            ],
                        }
                    ],
                },
                {
                    "order_index": 2,
                    "title": "Daily Routine",
                    "description": "Talk about mornings, work, and hobbies",
                    "icon_name": "sun",
                    "node_type": "lesson",
                    "xp_reward": 25,
                    "lessons": [
                        {
                            "lesson_index": 1,
                            "title": "Work & Study",
                            "xp_reward": 25,
                            "exercises": [
                                _ex(
                                    1,
                                    "word_bank",
                                    "Translate this sentence",
                                    "Yo trabajo todos los días.",
                                    "Yo trabajo todos los días.",
                                    "oscar",
                                    [
                                        {"word": "trabajo", "hint": "work"},
                                        {"word": "todos los días", "hint": "every day"},
                                    ],
                                    {"words": ["I", "work", "every", "day", "study", "never", "night"]},
                                    {"accepted": ["I work every day"], "display": "I work every day."},
                                    "'todos los días' literally means 'all the days' = 'every day'.",
                                ),
                                _ex(
                                    2,
                                    "match_pairs",
                                    "Tap the matching pairs",
                                    "",
                                    "",
                                    "duo",
                                    [],
                                    {
                                        "pairs": [
                                            {"left": "trabajar", "right": "to work"},
                                            {"left": "estudiar", "right": "to study"},
                                            {"left": "leer", "right": "to read"},
                                            {"left": "dormir", "right": "to sleep"},
                                        ]
                                    },
                                    {
                                        "pairs": {
                                            "trabajar": "to work",
                                            "estudiar": "to study",
                                            "leer": "to read",
                                            "dormir": "to sleep",
                                        }
                                    },
                                    "Infinitive verbs end in -ar, -er, or -ir!",
                                ),
                                _ex(
                                    3,
                                    "type_answer",
                                    "Write this in English",
                                    "Me gusta leer libros.",
                                    "Me gusta leer libros.",
                                    "lily",
                                    [
                                        {"word": "Me gusta", "hint": "I like"},
                                        {"word": "leer", "hint": "to read"},
                                        {"word": "libros", "hint": "books"},
                                    ],
                                    {"placeholder": "Type in English"},
                                    {"accepted": ["I like to read books", "I like reading books"], "display": "I like to read books."},
                                    "'Me gusta + infinitive' expresses what you like doing.",
                                ),
                            ],
                        }
                    ],
                },
                {
                    "order_index": 3,
                    "title": "Course Finale",
                    "description": "Complete your Spanish foundations!",
                    "icon_name": "trophy",
                    "node_type": "trophy",
                    "xp_reward": 40,
                    "lessons": [
                        {
                            "lesson_index": 1,
                            "title": "Final Spanish Challenge",
                            "xp_reward": 40,
                            "exercises": [
                                _ex(
                                    1,
                                    "word_bank",
                                    "Translate this sentence",
                                    "Mañana voy a España con mi familia.",
                                    "Mañana voy a España con mi familia.",
                                    "duo",
                                    [],
                                    {"words": ["Tomorrow", "I", "am", "going", "to", "Spain", "with", "my", "family", "today"]},
                                    {"accepted": ["Tomorrow I am going to Spain with my family"], "display": "Tomorrow I am going to Spain with my family."},
                                    "¡Felicidades! You've got real conversational Spanish!",
                                ),
                                _ex(
                                    2,
                                    "type_answer",
                                    "Write this in Spanish",
                                    "I like Spanish.",
                                    "Me gusta el español.",
                                    "duo",
                                    [],
                                    {"placeholder": "Type in Spanish"},
                                    {"accepted": ["Me gusta el espanol", "Me gusta el español"], "display": "Me gusta el español."},
                                    "¡Excelente trabajo!",
                                ),
                            ],
                        }
                    ],
                },
            ],
        },
    ]

    created_skills: list[Skill] = []
    created_lessons: list[Lesson] = []

    for u_data in units_data:
        unit = Unit(
            course_id=course.id,
            order_index=u_data["order_index"],
            title=u_data["title"],
            description=u_data["description"],
            color_hex=u_data["color_hex"],
            shadow_hex=u_data["shadow_hex"],
            guidebook_json=json.dumps(u_data["guidebook"]),
        )
        db.add(unit)
        db.flush()

        for s_data in u_data["skills"]:
            lessons_list = s_data["lessons"]
            skill = Skill(
                unit_id=unit.id,
                order_index=s_data["order_index"],
                title=s_data["title"],
                description=s_data["description"],
                icon_name=s_data["icon_name"],
                node_type=s_data["node_type"],
                total_lessons=len(lessons_list) if lessons_list else 1,
                xp_reward=s_data["xp_reward"],
            )
            db.add(skill)
            db.flush()
            created_skills.append(skill)

            for l_data in lessons_list:
                lesson = Lesson(
                    skill_id=skill.id,
                    lesson_index=l_data["lesson_index"],
                    title=l_data["title"],
                    xp_reward=l_data["xp_reward"],
                )
                db.add(lesson)
                db.flush()
                created_lessons.append(lesson)

                for ex_data in l_data["exercises"]:
                    ex = Exercise(lesson_id=lesson.id, **ex_data)
                    db.add(ex)

    # Seed Default Learner + 11 Realistic Leaderboard Peers
    today_str = "2026-12-12"
    yesterday_str = (date.fromisoformat(today_str) - timedelta(days=1)).isoformat()

    default_user = User(
        username="alex_learner",
        display_name="Alex Rivera",
        avatar_emoji="🦉",
        avatar_color="#58CC02",
        is_default=True,
        total_xp=245,
        weekly_xp=135,
        daily_xp=15,
        daily_goal=30,
        streak_count=5,
        longest_streak=5,
        last_active_date=yesterday_str,
        simulated_date=today_str,
        hearts=5,
        max_hearts=5,
        hearts_updated_at=datetime.now(timezone.utc),
        gems=520,
        league_name="Emerald League",
        sound_enabled=True,
        dark_mode=False,
    )
    db.add(default_user)
    db.flush()

    # Give default user completion on Skill 1 ("Basics 1") so path shows Completed + Available + Locked!
    first_skill = created_skills[0]
    db.add(
        UserSkillProgress(
            user_id=default_user.id,
            skill_id=first_skill.id,
            completed_lessons=first_skill.total_lessons,
            crowns=1,
            is_legendary=False,
            chest_opened=False,
        )
    )
    for lesson in first_skill.lessons:
        db.add(
            UserLessonCompletion(
                user_id=default_user.id,
                lesson_id=lesson.id,
                xp_earned=lesson.xp_reward,
                accuracy_percent=100,
                duration_seconds=42,
            )
        )

    # Seed XP logs for past 5 days for calendar & weekly chart
    base_day = date.fromisoformat(today_str)
    past_xps = [30, 45, 25, 35, 15]
    for idx, xp_val in enumerate(reversed(past_xps)):
        log_day = (base_day - timedelta(days=idx)).isoformat()
        db.add(XPLog(user_id=default_user.id, date=log_day, xp_earned=xp_val, source="lesson"))

    # Seed Achievements for default user
    achievements_seed = [
        ("wildfire", "Wildfire", "Reach a 7-day streak", "🔥", "#FF9600", 1, default_user.streak_count, 7, None),
        ("sage", "Sage", "Earn 500 total XP", "⚡", "#FFC800", 1, default_user.total_xp, 500, None),
        ("scholar", "Scholar", "Complete 5 lessons", "📚", "#1CB0F6", 1, 2, 5, None),
        ("sharpshooter", "Sharpshooter", "Finish 3 lessons with 100% accuracy", "🎯", "#58CC02", 1, 2, 3, None),
        ("royalty", "Royalty", "Earn 3 skill crowns", "👑", "#CE82FF", 1, 1, 3, None),
    ]
    for key, title, desc, icon, color, lvl, prog, target, unlocked in achievements_seed:
        db.add(
            UserAchievement(
                user_id=default_user.id,
                achievement_key=key,
                title=title,
                description=desc,
                icon=icon,
                color_hex=color,
                level=lvl,
                progress=prog,
                target=target,
                unlocked_at=unlocked,
            )
        )

    # Seed 11 Leaderboard peers
    peers = [
        ("sofia_es", "Sofía Mendoza", "🦊", "#FF9600", 340, 1280, 18),
        ("liam_poly", "Liam Chen", "🐼", "#1CB0F6", 295, 940, 11),
        ("maya_lingo", "Maya Patel", "🦋", "#CE82FF", 240, 860, 9),
        ("lucas_v", "Lucas Novak", "🦁", "#FFC800", 190, 720, 7),
        ("emma_k", "Emma Johansson", "🐨", "#00CD9C", 160, 610, 6),
        ("noah_b", "Noah Brooks", "🐸", "#58CC02", 125, 480, 4),
        ("chloe_m", "Chloé Martin", "🦄", "#FF86D0", 105, 390, 3),
        ("tariq_z", "Tariq Al-Mansoor", "🦅", "#FF4B4B", 85, 310, 3),
        ("hana_s", "Hana Sato", "🐱", "#1CB0F6", 60, 220, 2),
        ("omar_r", "Omar Reyes", "🐻", "#A560E8", 40, 150, 1),
        ("elena_g", "Elena Garcia", "🐝", "#FFC800", 20, 90, 1),
    ]
    for uname, dname, emoji, color, wxp, txp, streak in peers:
        db.add(
            User(
                username=uname,
                display_name=dname,
                avatar_emoji=emoji,
                avatar_color=color,
                is_default=False,
                total_xp=txp,
                weekly_xp=wxp,
                daily_xp=min(wxp, 45),
                daily_goal=30,
                streak_count=streak,
                longest_streak=streak,
                last_active_date=today_str,
                simulated_date=today_str,
                hearts=5,
                max_hearts=5,
                gems=250,
                league_name="Emerald League",
            )
        )

    db.commit()
