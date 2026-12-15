# 🛡️ SafeSend AI
### Privacy-Aware Communication Screening Using Multilingual NLP and Machine Learning

SafeSend AI is a machine learning-based communication security research project designed to identify suspicious messages, spam, scams, and phishing attempts across multiple languages and communication channels.

The project investigates the performance of traditional machine learning classifiers on English SMS, Romanized Hinglish, email phishing, and Devanagari Hindi SMS datasets. It aims to establish lightweight, reproducible NLP baselines for privacy-aware pre-send communication screening.

---
Deployed link: https://safesend-ai.onrender.com/ui/

## 🎯 Project Objectives

- Detect suspicious, spam, scam, and phishing-related messages.
- Evaluate multilingual text classification across English, Hinglish, and Devanagari Hindi.
- Compare traditional machine learning algorithms using a standardized NLP pipeline.
- Investigate the effects of class imbalance, duplicate records, and linguistic diversity.
- Establish reproducible baseline experiments for future privacy-aware communication security systems.

## 🧠 Research Methodology

The experimental pipeline consists of the following stages:

1. **Dataset Collection:** Four communication datasets representing different languages, scripts, and channels.
2. **Data Preprocessing:** Text cleaning, Unicode NFC normalization, lowercase conversion, label normalization, duplicate removal, and Devanagari script filtering.
3. **Feature Extraction:** TF-IDF vectorization using unigram and bigram features.
4. **Model Training:** Training and comparison of three traditional machine learning classifiers.
5. **Model Evaluation:** Stratified data splitting, five-fold cross-validation, and multiple classification metrics.
6. **Research Analysis:** Dataset redundancy auditing, class-imbalance analysis, confusion matrices, feature interpretation, and performance comparison.

## 📂 Datasets

The research uses four binary text-classification datasets.

| Dataset | Language / Script | Cleaned Records |
|---|---|---:|
| SMS Spam | English | 5,157 |
| Cyber Scam | Romanized Hinglish | 743 |
| Email Phishing | English | 82,077 |
| Hindi SMS | Devanagari | 5,109 |

**Dataset preprocessing highlights:**

- English SMS: 415 duplicate records removed.
- Hinglish: 9,257 exact duplicates removed from 10,000 original records.
- Email phishing: 408 duplicate records removed.
- Hindi SMS: 440 duplicates and 23 non-Devanagari records removed.

The Hinglish dataset audit revealed substantial redundancy, highlighting the importance of dataset quality and linguistic diversity in multilingual security research.

*Note: The Hindi SMS dataset contains machine-translated material and should not be interpreted as an independently collected natural Hindi scam corpus.*

## ⚙️ Machine Learning Models

Three classifiers were evaluated using TF-IDF features.

| Algorithm | Description |
|---|---|
| Logistic Regression | Probabilistic linear classification |
| Linear Support Vector Machine | Maximum-margin classification |
| Multinomial Naive Bayes | Probabilistic classification using word-feature distributions |

### Feature Extraction: TF-IDF

The project uses Term Frequency–Inverse Document Frequency (TF-IDF) to transform textual messages into numerical feature vectors.

Configuration:

- Maximum features: 30,000
- N-gram range: (1, 2)
- Minimum document frequency: 1
- Sublinear term frequency: Enabled
- Random seed: 42

## 📊 Experimental Setup

The datasets were divided using stratified sampling:

- Training: 70%
- Validation: 15%
- Testing: 15%

Five-fold Stratified Cross-Validation was performed on the training partition.

### Evaluation Metrics

- Accuracy
- Precision
- Recall
- F1-score
- Macro-F1
- Precision-Recall AUC (PR-AUC)
- ROC-AUC

Macro-F1 was particularly important because the datasets contained different class distributions.

## 🏆 Research Results

The following table presents the best-performing classifier for each dataset based on held-out Macro-F1.

| Dataset | Best Classifier | Accuracy | Macro-F1 |
|---|---|---:|---:|
| English SMS | Logistic Regression | 98.71% | 0.9700 |
| Hinglish Scam | All Three Models | 100% | 1.0000 |
| Email Phishing | Linear SVM | 99.16% | 0.9915 |
| Hindi SMS | Linear SVM | 96.35% | 0.9127 |

### Key Findings

- Logistic Regression achieved the strongest Macro-F1 on English SMS spam.
- Linear SVM performed best on email phishing and Devanagari Hindi SMS.
- All three classifiers achieved perfect scores on the deduplicated Hinglish dataset.
- Multinomial Naive Bayes demonstrated significant recall degradation on imbalanced Hindi SMS data.
- Dataset redundancy and repetitive templates substantially influenced the Hinglish classification results.

## 🔬 Research Novelty and Original Contributions

The research makes the following contributions:

**1. Multilingual Empirical Evaluation**

A unified experimental framework compares three traditional machine learning classifiers across four communication datasets involving English, Romanized Hinglish, and Devanagari Hindi.

**2. Hinglish Dataset Redundancy Investigation**

The study identifies substantial redundancy in the Romanized Hinglish cyber-scam dataset. Removing 9,257 exact duplicate records from 10,000 original records leaves only 743 unique messages.

This finding highlights the importance of genuine linguistic diversity and reliable dataset construction.

**3. Cross-Script Performance Analysis**

The research examines classification performance differences between English SMS and Devanagari Hindi SMS, highlighting the challenges associated with multilingual text representation.

**4. Class-Imbalance Behaviour Analysis**

The study demonstrates how class imbalance can affect classifier behaviour, particularly the severe recall degradation observed with Multinomial Naive Bayes on Hindi SMS data.

**5. Reproducible Experimental Framework**

Standardized preprocessing, stratified partitioning, five-fold cross-validation, multiple evaluation metrics, and saved scikit-learn pipelines provide reproducible baseline results for future research.

## 🏗️ Proposed SafeSend Architecture

The broader SafeSend AI vision consists of six conceptual modules:

1. **PII Entity Extraction:** Identifying sensitive information such as OTPs, phone numbers, email addresses, and financial identifiers.
2. **Multi-Turn Conversation Modelling:** Understanding conversational context rather than examining isolated messages.
3. **Social-Engineering Detection:** Identifying urgency, impersonation, suspicious requests, and manipulation patterns.
4. **Multilingual Script Processing:** Supporting English, Romanized Hinglish, and Devanagari Hindi.
5. **Risk Synthesis:** Combining different signals to estimate communication risk.
6. **LLM-Based Generative Rewriting:** Providing explanations and suggesting safer message alternatives.

**Research scope:** The reported experiments evaluate the offline classical machine learning classification layer. The remaining contextual privacy and generative components represent the broader proposed architecture and future development directions.

## 🚀 Technologies Used

| Technology | Purpose |
|---|---|
| Python | Core programming language |
| Pandas | Dataset manipulation |
| NumPy | Numerical operations |
| Scikit-learn | Machine learning and evaluation |
| TF-IDF | Text feature extraction |
| Matplotlib | Data visualization |
| Seaborn | Statistical visualization |
| Joblib | Model serialization |
| Jupyter Notebook / Google Colab | Experimental development |

## 💻 Installation and Execution

### 1. Clone the repository

```bash
git clone https://github.com/nitikamaan/safesend_antigravity.git
```

### 2. Navigate to the project

```bash
cd safesend_antigravity
```

### 3. Install dependencies

```bash
pip install pandas numpy scikit-learn matplotlib seaborn joblib
```

### 4. Run the research notebook

Open the Jupyter Notebook:

```bash
jupyter notebook
```

Alternatively, upload the notebook to Google Colab and provide the required dataset CSV files when prompted.

### 5. Execute the experiments

Run the notebook cells sequentially to perform:

- Dataset inspection and preprocessing.
- TF-IDF feature extraction.
- Model training and cross-validation.
- Performance evaluation.
- Confusion matrix generation.
- Error analysis.
- Model and experiment-output saving.

*The research notebook requires the corresponding dataset CSV files. Dataset files are not assumed to be included in this repository.*

## 📁 Research Outputs

The experimental pipeline generates:

- Trained machine learning pipelines (`.joblib`).
- Dataset summary reports.
- Classification performance metrics.
- Confusion matrices.
- Test-set prediction records.
- Bootstrap confidence intervals.
- Experiment metadata.
- Research visualizations.

## ⚠️ Limitations

- The Hinglish dataset contains substantial duplicate and near-duplicate templates.
- The Hindi SMS corpus contains machine-translated content.
- Traditional TF-IDF classifiers have limited contextual understanding.
- Independent English and Hindi partitions may share underlying source-message information.
- The evaluated models do not independently determine whether a particular PII disclosure is contextually safe.
- Real-world deployment requires further testing on naturally occurring multilingual communication.

## 🔮 Future Scope

- Develop naturally collected multilingual scam datasets.
- Introduce group-based evaluation to reduce template leakage.
- Explore Devanagari-aware tokenization and character-level features.
- Integrate contextual transformer-based models.
- Implement dedicated PII entity extraction.
- Introduce multi-turn conversational risk analysis.
- Develop calibrated risk scores and user-facing security warnings.
- Integrate LLM-based explanations and safer message rewriting.
- Conduct real-world usability and performance evaluation.

## 📄 Research Publication

This project is supported by the research paper:

**"SafeSend AI: An Empirical Comparison of Classical Machine Learning Classifiers Across Multilingual Communication Datasets for Privacy-Aware Screening."**

The paper presents the experimental methodology, comparative results, research contributions, dataset analysis, and future directions.

## 👩‍💻 Author

**Nitika Maan**

B.Tech – Computer Science and Engineering (AI & ML)

KIET Group of Institutions

GitHub: [@nitikamaan](https://github.com/nitikamaan)

## 📜 License

This project is intended for academic research and educational purposes. Dataset usage and redistribution remain subject to the respective dataset licenses and terms.

---

**SafeSend AI — Making Digital Communication Safer Through Intelligent Screening.**
