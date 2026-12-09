# chinking strategy
TOKENS: the chunk size will be 600-900 tokens because we are working for technical guides and manuals ---> because it require deep refrence.
strategy: Sentence chunking because we want to split based on meaninng. 
refrence: [text](https://www.geeksforgeeks.org/artificial-intelligence/chunking-strategies/)

library: LongChain
    ---- pip install langchain-experimental

the splitter will need an embedding model since it is splitter by meaning so we are using a local library not openAI embedding because I am broke bro
library: sentence-transformers
    ------ uv add langchain-huggingface sentence-transformers

for storing the vectors and implement searching we will be using FAISS
 ------ uv add faiss-cpu langchain-community