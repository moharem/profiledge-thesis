import csv
import os
import torch
from transformers import AutoModelForSequenceClassification, AutoTokenizer, DataCollatorWithPadding, Trainer, TrainingArguments, set_seed

MODEL_NAME = "FacebookAI/xlm-roberta-base"
TRAINING_DIR = "training"
MODEL_DIR = "model"
LABELS = ["other", "task", "requirement", "nice-to-have", "required-language"]
CONTEXT_CHARACTERS = 1000
MAX_TOKENS = 512
EPOCHS = 4
LEARNING_RATE = 2e-5
BATCH_SIZE = 8
SEED = 42


def read_sheet(posting_id):
    with open(os.path.join(TRAINING_DIR, posting_id + ".csv"), encoding="utf-8", newline="") as sheet_file:
        return list(csv.DictReader(sheet_file))


def make_examples(sheet_rows, tokenizer):
    examples = []
    sentences_above = []
    for sheet_row in sheet_rows:
        text_above = "\n".join(sentences_above)[-CONTEXT_CHARACTERS:]
        example = tokenizer(text_above, sheet_row["sentence"], truncation="only_first", max_length=MAX_TOKENS)
        example["labels"] = LABELS.index(sheet_row["label"] or "other")
        examples.append(example)
        sentences_above.append(sheet_row["sentence"])
    return examples


def weighted_loss(outputs, labels, num_items_in_batch):
    return torch.nn.functional.cross_entropy(outputs.logits.float(), labels, weight=torch.tensor(class_weights, device=labels.device))


posting_ids = []
for file_name in sorted(os.listdir(TRAINING_DIR)):
    if file_name.endswith(".csv"):
        posting_ids.append(file_name.removesuffix(".csv"))
if len(posting_ids) != 60:
    raise SystemExit(f"{TRAINING_DIR} has {len(posting_ids)} sheets, not 60")

set_seed(SEED)
tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME, truncation_side="left")
training_examples = []
for posting_id in posting_ids:
    training_examples.extend(make_examples(read_sheet(posting_id), tokenizer))

label_counts = [0, 0, 0, 0, 0]
for example in training_examples:
    label_counts[example["labels"]] += 1
class_weights = []
for index in range(len(LABELS)):
    class_weights.append((len(training_examples) / (len(LABELS) * label_counts[index])) ** 0.5)
    print(LABELS[index], label_counts[index], round(class_weights[index], 2))
print("sentences", len(training_examples))

model = AutoModelForSequenceClassification.from_pretrained(MODEL_NAME, id2label=dict(enumerate(LABELS)))
training_arguments = TrainingArguments(
    output_dir="checkpoints",
    num_train_epochs=EPOCHS,
    learning_rate=LEARNING_RATE,
    per_device_train_batch_size=BATCH_SIZE,
    seed=SEED,
    fp16=True,
    save_strategy="no",
    report_to="none",
)
trainer = Trainer(model=model, args=training_arguments, train_dataset=training_examples, data_collator=DataCollatorWithPadding(tokenizer), compute_loss_func=weighted_loss)
trainer.train()
trainer.save_model(MODEL_DIR)
tokenizer.save_pretrained(MODEL_DIR)
